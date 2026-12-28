import { useEffect, useState } from 'react';
import useResume from '../../hooks/userResume';
import { readServerResponse, showError, showSuccess } from '../../utils/notifications';
import { API_URL } from '../../utils/api';
import { useQueryClient } from '@tanstack/react-query';

const JobMatch = () => {
    const [jobDescription, setJobDescription] = useState('');
    const [selectedResumeId, setSelectedResumeId] = useState('');
    const [loading, setLoading] = useState(false);
    const [analysis, setAnalysis] = useState(null);
    const [error, setError] = useState('');
    const { data, isPending, isError } = useResume();
    const queryClient = useQueryClient();
    const { resumes = [] } = data ?? {};

    useEffect(() => {
        if (isError) showError('Could not load your resumes.', 'Resume loading failed');
    }, [isError]);

    const wordCount = jobDescription.trim() ? jobDescription.trim().split(/\s+/).length : 0;

    const triggerAnalysis = async (e) => {
        e.preventDefault();
        setError('');

        if (!selectedResumeId || !jobDescription.trim()) {
            setError('Please select a resume and enter a job description.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/resumes/jobMatch`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resumeId: selectedResumeId, jobDescription }),
            });

            const payload = await readServerResponse(res, 'Unable to analyze the job match.');

            const update = payload?.response?.update ?? payload?.update ?? payload?.response ?? payload;
            setAnalysis(update);
            showSuccess(payload.message || 'Your job match analysis is ready.', 'Job match complete');
            queryClient.invalidateQueries({ queryKey: ['history'] });

            setTimeout(() => {
                document.getElementById('results-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        } catch (err) {
            setError(err.message || 'Unable to analyze the job match.');
            showError(err.message, 'Job match failed');
        } finally {
            setLoading(false);
        }
    };

    const overallScore = analysis?.overallScore ?? 0;
    const dimensions = [
        { icon: 'code', label: 'Skills Match', value: analysis?.dimensions?.skillsMatch ?? 0, color: '#4752C3' },
        { icon: 'key', label: 'Keyword Match', value: analysis?.dimensions?.keywordMatch ?? 0, color: '#4648D4' },
        { icon: 'work_history', label: 'Experience Match', value: analysis?.dimensions?.experienceMatch ?? 0, color: '#5A5E69' },
    ];
    const matchedSkills = analysis?.matchedSkills ?? [];
    const missingSkills = analysis?.missingSkills ?? [];
    const matchedRequirements = analysis?.matchedRequirements ?? [];
    const missingRequirements = analysis?.missingRequirements ?? [];
    const recommendations = analysis?.recommendations ?? [];
    const circumference = 314.159;
    const dashOffset = circumference * (1 - overallScore / 100);

    return (
        <main className="box-border min-h-screen w-full min-w-0 overflow-x-hidden bg-radial from-[#FAF8FF] to-[#E1E0FF]/30 px-4 pb-4 pt-[calc(10vh+1.5rem)] pl-20 sm:px-8 sm:pb-8 sm:pl-24 lg:pl-[calc(20vw+4rem)] lg:pr-16">
            <div className="flex flex-col pt-4 sm:px-5 sm:pt-8 lg:px-10">
                <section className='pb-6 flex flex-col gap-1'>
                    <h1 className='font-bold text-[28px] leading-9 tracking-[-0.7px] text-[#1A1B20]'>Job Match</h1>
                    <p className='text-[18px] leading-7 text-[#454653]'>Check how well your resume matches a job description.</p>
                </section>

                <section className='pb-9'>
                    <form onSubmit={triggerAnalysis} className='p-6 flex flex-col gap-6 bg-white shadow-sm rounded-xl'>
                        <div className='grid grid-cols-12 gap-4 items-end'>
                            <div className='col-span-12 md:col-span-8 flex flex-col gap-1'>
                                <label htmlFor="resume" className='flex items-center gap-2'>
                                    <span className="material-symbols-outlined text-[#4752C3] text-[20px]!">description</span>
                                    <span className='font-semibold text-[#1A1B20] text-[18px]'>Select Resume</span>
                                </label>
                                <div className='h-12 pl-4 pr-10 rounded-lg bg-white shadow-sm'>
                                    <select id="resume" name="resume" className='w-full h-full outline-none bg-transparent' value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}>
                                        <option value="" disabled>Select a resume</option>
                                        {isPending ? <option value="" disabled>Loading resumes...</option> : resumes.length > 0 ? resumes.map((resumeItem) => (
                                            <option key={resumeItem._id} value={resumeItem._id}>{resumeItem.originalFileName}</option>
                                        )) : <option value="" disabled>Please upload some resumes.</option>}
                                    </select>
                                </div>
                                {isError && <p className='text-sm text-[#93000A]'>Unable to load resumes.</p>}
                            </div>
                            <div className='col-span-12 md:col-span-4 pb-1'>
                                <div className='flex gap-3 px-4 py-2.5 bg-[#F4F3FA] rounded-lg'>
                                    <span className='material-symbols-outlined text-[#4752C3]'>verified</span>
                                    <div>
                                        <div className='uppercase font-semibold text-[11px] leading-4 tracking-[0.55px] text-[#454653]'>Parsing Status</div>
                                        <div className='font-semibold text-[15px] leading-5 text-[#1A1B20]'>100% Parsed (ATS Ready)</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className='flex flex-col gap-1'>
                            <div className='flex items-center justify-between'>
                                <label htmlFor="job-description" className='flex items-center gap-2'>
                                    <span className='material-symbols-outlined text-[#4752C3] text-[20px]!'>assignment</span>
                                    <span className='font-semibold text-[18px] leading-6.5 text-[#1A1B20]'>Job Description</span>
                                </label>
                                <span className='font-semibold text-[13px] text-[#454653]'>Word count: {wordCount} words</span>
                            </div>
                            <textarea name="job-description" id="job-description" rows={7} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder='Enter your Job Description' className='w-full p-4 bg-white rounded-xl shadow-sm text-[16px] leading-6 text-[#1A1B20] outline-none focus:ring-2 focus:ring-[#4752C3] resize-y custom-scrollbar' />
                        </div>

                        {error && <p className='rounded-lg bg-[#FFDAD6]/50 px-4 py-3 text-sm font-medium text-[#93000A]'>{error}</p>}

                        <div className='flex flex-col sm:flex-row items-center justify-end gap-4 pt-1'>
                            <button type="submit" disabled={loading} className='w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#7C87FB] text-[#040F90] font-semibold text-[15px] px-8 py-3.5 rounded-lg shadow-sm hover:bg-[#6063EE] hover:text-[#FFFBFF] transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70'>
                                <span className={`material-symbols-outlined text-[20px]! ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'bolt'}</span>
                                <span>{loading ? 'Comparing...' : 'Analyze Match'}</span>
                            </button>
                        </div>
                    </form>
                </section>

                {analysis && (
                    <section id="results-container" className='flex flex-col gap-6'>
                        <div className='flex items-center justify-between gap-4'>
                            <div className='flex items-center gap-2'>
                                <span className='w-2.5 h-6 bg-[#4752C3] rounded-full'></span>
                                <h2 className='font-bold text-[22px] text-[#1A1B20]'>Analysis Results</h2>
                            </div>
                            <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E1E0FF] text-[#07006C] font-semibold text-[13px]'>
                                <span className='w-2 h-2 rounded-full bg-[#4648D4]'></span> Comparison Complete
                            </span>
                        </div>

                        <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
                            <div className='lg:col-span-5 bg-white rounded-xl shadow-sm p-6 flex flex-col justify-between'>
                                <div className='flex items-start justify-between gap-3'>
                                    <div className='flex flex-col'>
                                        <span className='font-semibold text-[13px] uppercase tracking-wider text-[#454653]'>Overall Verdict</span>
                                        <span className='font-semibold text-[18px] text-[#1A1B20]'>{overallScore >= 70 ? 'Strong Candidate Alignment' : 'Needs Improvement'}</span>
                                    </div>
                                </div>
                                {analysis['job.title'] && (
                                    <div className='mt-4 rounded-lg bg-[#F4F3FA] p-4'>
                                        <p className='font-semibold text-[17px] text-[#1A1B20]'>{analysis['job.title']}</p>
                                        <p className='text-sm text-[#454653]'>{analysis['job.company']} • {analysis['job.location']} • {analysis['job.jobType']}</p>
                                    </div>
                                )}
                                <div className='flex flex-col items-center justify-center py-6'>
                                    <div className='relative w-44 h-44 flex items-center justify-center'>
                                        <svg className='w-full h-full -rotate-90' viewBox="0 0 120 120">
                                            <circle cx="60" cy="60" r="50" fill="transparent" stroke="#EFEDF4" strokeWidth="10" />
                                            <circle cx="60" cy="60" r="50" fill="transparent" stroke="#4752C3" strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} />
                                        </svg>
                                        <div className='absolute flex flex-col items-center justify-center'><span className='text-[48px] leading-none font-bold text-[#1A1B20]'>{overallScore}<span className='text-[28px] text-[#4752C3]'>%</span></span><span className='font-semibold text-[13px] text-[#454653] uppercase tracking-wider mt-1'>Match Score</span></div>
                                    </div>
                                </div>
                                <div className='bg-[#F4F3FA]/60 p-4 rounded-lg flex items-center justify-between'>
                                    <div className='flex items-center gap-2'><span className='material-symbols-outlined text-[#4752C3] text-[20px]!'>thumb_up</span><span className='text-[14px] font-medium text-[#1A1B20]'>ATS Screen Threshold: 70%</span></div>
                                    <span className='font-bold text-[13px] text-[#4648D4]'>{overallScore >= 70 ? 'Passed' : 'Not passed'}</span>
                                </div>
                            </div>

                            <div className='lg:col-span-7 bg-white rounded-xl shadow-sm p-6 flex flex-col'>
                                <h3 className='font-semibold text-[20px] text-[#1A1B20] mb-1'>Dimension Breakdown</h3>
                                <p className='text-[14px] text-[#454653] mb-6'>Granular comparison between role expectations and your extracted credentials.</p>
                                <div className='flex flex-col gap-4'>
                                    {dimensions.map((d) => (
                                        <div key={d.label} className='flex flex-col gap-1.5 p-4 rounded-lg bg-[#F4F3FA]/50'>
                                            <div className='flex justify-between items-center'><div className='flex items-center gap-2'><span className='material-symbols-outlined text-[20px]!' style={{ color: d.color }}>{d.icon}</span><span className='font-semibold text-[18px] text-[#1A1B20]'>{d.label}</span></div><span className='font-bold text-[22px]' style={{ color: d.color }}>{d.value}%</span></div>
                                            <div className='w-full bg-[#EFEDF4] h-2.5 rounded-full overflow-hidden'><div className='h-full rounded-full transition-all duration-500' style={{ width: `${d.value}%`, backgroundColor: d.color }} /></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {analysis.summary && (
                            <div className='bg-white rounded-xl shadow-sm p-6'><h3 className='mb-2 font-semibold text-[20px] text-[#1A1B20]'>Summary</h3>
                                <p className='text-[16px] leading-6 text-[#454653]'>{analysis.summary}</p>
                            </div>
                        )}

                        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                            <SkillCard title="Matched Skills" count={`${matchedSkills.length} Found`} items={matchedSkills} icon="check_circle" matched />
                            <SkillCard title="Missing Skills" count={`${missingSkills.length} Gap Areas`} items={missingSkills} icon="warning" />
                        </div>

                        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                            <RequirementCard title="Matched Requirements" items={matchedRequirements} matched />
                            <RequirementCard title="Missing Requirements" items={missingRequirements} />
                        </div>

                        <div className='bg-white rounded-xl shadow-sm p-6 flex flex-col gap-4'>
                            <div className='flex items-center gap-2'><div className='w-8 h-8 rounded-lg bg-[#4752C3] flex items-center justify-center text-white'><span className='material-symbols-outlined text-[20px]!'>lightbulb</span></div><h3 className='font-semibold text-[20px] text-[#1A1B20]'>Recommendations</h3></div>
                            <div className='flex flex-col gap-2 mt-2'>
                                {recommendations.map((r, i) => (
                                    <div key={`${r.title}-${i}`} className='flex items-start gap-4 p-4 rounded-lg bg-[#F4F3FA]'>
                                        <div className='shrink-0 w-8 h-8 mt-0.5 rounded-full bg-[#E1E0FF] text-[#07006C] flex items-center justify-center font-bold text-[13px]'>{String(i + 1).padStart(2, '0')}</div>
                                        <div className='flex flex-col gap-1 min-w-0'><div className='flex flex-wrap items-center gap-2'><span className='font-semibold text-[18px] text-[#1A1B20]'>{r.title}</span>{r.priority && <span className='rounded-full bg-[#E1E0FF] px-2 py-0.5 text-xs font-semibold text-[#07006C]'>{r.priority}</span>}{r.category && <span className='text-xs text-[#454653]'>{r.category}</span>}</div><p className='text-[16px] leading-6 text-[#454653]'>{r.description}</p></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
};

const SkillCard = ({ title, count, items, icon, matched = false }) => (
    <div className='bg-white rounded-xl shadow-sm p-6 flex flex-col gap-4'>
        <div className='flex items-center justify-between gap-3'>
            <div className='flex items-center gap-2'>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${matched ? 'bg-[#E0E0FF] text-[#000569]' : 'bg-[#FFDAD6] text-[#93000A]'}`}>
                    <span className='material-symbols-outlined text-[20px]'>{icon}</span>
                </div>
                <h3 className='font-semibold text-[20px] text-[#1A1B20]'>{title}</h3>
            </div>
            <span className={`px-2.5 py-1 rounded-full font-semibold text-[13px] ${matched ? 'bg-[#EFEDF4] text-[#1A1B20]' : 'bg-[#FFDAD6]/60 text-[#93000A]'}`}>{count}</span>
        </div>
        <div className='flex flex-wrap gap-2.5 pt-2'>
            {items.length ? items.map((item) => <span key={item} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold text-[15px] ${matched ? 'bg-[#E1E0FF] text-[#07006C]' : 'bg-[#E9E7EE] text-[#454653]'}`}><span className='material-symbols-outlined text-[18px]'>{matched ? 'done' : 'close'}</span>{item}</span>) : <p className='text-sm text-[#454653]'>None identified</p>}
        </div>
    </div>
);

const RequirementCard = ({ title, items, matched = false }) => (
    <div className='bg-white rounded-xl shadow-sm p-6 flex flex-col gap-3'>
        <div className='flex items-center gap-2'>
            <span className={`material-symbols-outlined ${matched ? 'text-[#4752C3]' : 'text-[#93000A]'}`}>
                {matched ? 'check_circle' : 'warning'}
            </span>
            <h3 className='font-semibold text-[20px] text-[#1A1B20]'>{title}</h3>
        </div>
        {items.length ? <ul className='list-disc space-y-2 pl-5 text-[15px] leading-6 text-[#454653]'>{items.map((item) => <li key={item}>{item}</li>)}</ul> : <p className='text-sm text-[#454653]'>None identified</p>}
    </div>
);

export default JobMatch;
