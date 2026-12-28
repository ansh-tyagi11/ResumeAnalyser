import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import useResume from '../../hooks/userResume';
import { readServerResponse, showError, showSuccess } from '../../utils/notifications';
import { API_URL } from '../../utils/api';

const categories = [
    { key: 'atsCompatibility', title: 'ATS compatibility', icon: 'verified', label: 'Parsing & structure' },
    { key: 'skills', title: 'Skills', icon: 'psychology', label: 'Relevant capabilities' },
    { key: 'experience', title: 'Experience', icon: 'work', label: 'Impact & progression' },
    { key: 'formatting', title: 'Formatting', icon: 'format_align_left', label: 'Readability & layout' },
];

const ResumeAnalysis = () => {
    const { data, isPending, isError } = useResume();
    const queryClient = useQueryClient();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const resumes = data?.resumes ?? [];
    const pathId = location.pathname.split('/').pop()?.replace(/^id=/, '');
    const requestedId = searchParams.get('id') || (pathId && pathId !== 'resume-analysis' ? pathId : '');
    const [resumeId, setResumeId] = useState(requestedId);
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (requestedId) setResumeId(requestedId);
        else if (!resumeId && resumes.length) setResumeId(resumes[0]._id);
    }, [requestedId, resumeId, resumes]);

    useEffect(() => {
        if (!resumeId || isPending || isError) return;
        let cancelled = false;
        const loadSavedAnalysis = async () => {
            setLoading(true);
            setAnalysis(null);
            setError('');
            try {
                const response = await fetch(`${API_URL}/api/resumes/${resumeId}/analysis`, { credentials: 'include' });
                const result = await response.json().catch(() => ({}));
                if (response.status === 404) return;
                if (!response.ok) throw new Error(result.message || result.error || 'Could not load the saved analysis.');
                if (!cancelled) setAnalysis(result.analysis ?? result);
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Could not load the saved analysis.');
                    showError(err.message, 'Analysis unavailable');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        loadSavedAnalysis();
        return () => { cancelled = true; };
    }, [resumeId, isPending, isError]);

    const selectedResume = useMemo(() => resumes.find((resume) => resume._id === resumeId), [resumes, resumeId]);

    const analyzeResume = async () => {
        if (!resumeId || loading) return;
        setLoading(true);
        setError('');
        setAnalysis(null);
        try {
            const response = await fetch(`${API_URL}/api/resumes/analyze/${resumeId}`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            const result = await readServerResponse(response, 'Resume analysis could not be completed.');
            setAnalysis(result.analysis ?? result);
            showSuccess(result.message || 'Your resume analysis is ready.', 'Analysis complete');
            queryClient.invalidateQueries({ queryKey: ['history'] });
            queryClient.invalidateQueries({ queryKey: ['resume'] });
            navigate(`/resume-analysis/${resumeId}`, { replace: true });
        } catch (err) {
            setError(err.message || 'Could not reach the server. Please try again.');
            showError(err.message, 'Analysis failed');
        } finally {
            setLoading(false);
        }
    };

    const score = analysis?.overallScore ?? analysis?.overAllScore;
    const scores = analysis?.scores ?? {};
    const suggestions = analysis?.suggestions ?? analysis?.suggestion ?? [];
    const strengths = analysis?.strengths ?? [];

    return (
        <main className="box-border min-h-screen w-full min-w-0 overflow-x-hidden bg-radial from-[#FAF8FF] to-[#E1E0FF]/30 px-4 pb-8 pt-[calc(10vh+1.5rem)] pl-20 sm:px-8 sm:pl-24 lg:pl-[calc(20vw+4rem)] lg:pr-16">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 pt-4 sm:pt-8">
                <header className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
                    <div>
                        <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[#4752c3]">Resume insights</p>
                        <h1 className="text-2xl font-bold tracking-tight text-[#131B2E] sm:text-3xl">Resume Analysis</h1>
                        <p className="mt-1 text-sm text-[#5E6070]">Get an ATS and content review with practical ways to improve your resume.</p>
                    </div>
                    <button type="button" onClick={analyzeResume} disabled={!selectedResume || loading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#4752C3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#363FA8] disabled:cursor-not-allowed disabled:opacity-50">
                        <span className={`material-symbols-outlined text-[20px]! ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'auto_awesome'}</span>
                        {loading ? 'Analyzing…' : analysis ? 'Analyze again' : 'Analyze resume'}
                    </button>
                </header>

                {requestedId ? <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
                    <span className="material-symbols-outlined rounded-lg bg-[#EEF0FF] p-2 text-[#4752c3]">description</span>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#777888]">Selected resume</p>
                        <p className="truncate text-sm font-semibold text-[#202238]">{selectedResume?.originalFileName || selectedResume?.title || 'Loading resume…'}</p>
                    </div>
                </section> : <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
                    <label htmlFor="resume-select" className="mb-2 block text-sm font-semibold text-[#202238]">Choose a resume</label>
                    {isPending ? <p className="text-sm text-[#5E6070]">Loading your resumes…</p> : isError ? <p role="alert" className="text-sm text-rose-700">Could not load your resumes. Refresh the page and try again.</p> : resumes.length ? (
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <select id="resume-select" value={resumeId} onChange={(event) => { const id = event.target.value; setResumeId(id); setSearchParams({ id }); setAnalysis(null); setError(''); }} className="min-w-0 flex-1 rounded-lg border border-[#E2E1EA] bg-white px-4 py-3 text-sm text-[#202238] outline-none focus:border-[#4752C3] focus:ring-2 focus:ring-[#4752C3]/20">
                                {resumes.map((resume) => <option key={resume._id} value={resume._id}>{resume.title || resume.originalFileName || 'Untitled resume'}</option>)}
                            </select>
                            {selectedResume && <div className="flex items-center gap-2 rounded-lg bg-[#F5F5FC] px-4 py-3 text-xs text-[#5E6070]">
                                <span className="material-symbols-outlined text-[18px]! text-[#4752C3]">description</span>
                                <span className="max-w-[260px] truncate">{selectedResume.originalFileName}</span>
                                <span className="text-[#A4A4B2]">·</span>
                                <span>{selectedResume.fileType?.toUpperCase() || 'FILE'}</span>
                            </div>}
                        </div>
                    ) : <div className="rounded-xl border border-dashed border-[#D8D8E5] bg-[#FAFAFE] p-6 text-center">
                        <span className="material-symbols-outlined text-3xl text-[#777BC6]">upload_file</span>
                        <p className="mt-2 font-semibold text-[#202238]">No resume uploaded yet</p>
                        <p className="mt-1 text-sm text-[#5E6070]">Upload a PDF or Word document from My Resumes to get started.</p>
                    </div>}
                    {error && <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800"><span className="material-symbols-outlined text-[18px]!">error</span><span>{error}</span></div>}
                </section>}

                {analysis ? <>
                    <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                        <div className="flex flex-col justify-center gap-3 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#4752c3]">Overall score</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-5xl font-bold tracking-tight text-[#131B2E]">{score ?? '—'}</span>
                                <span className="text-lg font-semibold text-[#777888]">/100</span>
                            </div>
                            <p className="max-w-2xl text-sm leading-6 text-[#555768]">
                                {analysis.summary || 'Your analysis is ready. Review each category and use the recommendations below to strengthen your resume.'}</p>
                            {analysis.status && <span className="w-fit rounded-full bg-[#EEF0FF] px-3 py-1 text-xs font-semibold capitalize text-[#3943A5]">{analysis.status}</span>}
                        </div>
                        <div className="rounded-2xl bg-white p-6 shadow-sm">
                            <h2 className="mb-4 font-semibold text-[#202238]">Detected skills</h2>
                            {analysis.extractedSkills?.length ? <div className="flex flex-wrap gap-2">{analysis.extractedSkills.map((skill) => <span key={skill} className="rounded-full bg-[#EEF0FF] px-3 py-1.5 text-xs font-medium text-[#3943A5]">{skill}</span>)}</div> : <p className="text-sm text-[#777888]">No extracted skills were returned.</p>}
                            {!!analysis.missingSkills?.length && <><h3 className="mb-2 mt-5 text-sm font-semibold text-[#202238]">Skills to consider</h3><div className="flex flex-wrap gap-2">{analysis.missingSkills.map((skill) => <span key={skill} className="rounded-full bg-[#FFF3E8] px-3 py-1.5 text-xs font-medium text-[#9A4A12]">{skill}</span>)}</div></>}
                        </div>
                    </section>
                    <section>
                        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-[#202238]">Category breakdown</h2><span className="text-xs text-[#777888]">Based on your resume</span></div>
                        <div className="grid gap-4 sm:grid-cols-2">{categories.map((category) => {
                            const value = scores[category.key];
                            return <article key={category.key} className="rounded-xl bg-white p-5 shadow-sm">
                                <div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><span className="material-symbols-outlined rounded-lg bg-[#EEF0FF] p-2 text-[#4752c3] text-[20px]!">{category.icon}</span><div><h3 className="text-sm font-semibold text-[#202238]">{category.title}</h3><p className="text-xs text-[#777888]">{category.label}</p></div></div><span className="font-bold text-[#303B9D]">{value == null ? '—' : `${value}%`}</span></div>
                                <div className="h-2 overflow-hidden rounded-full bg-[#EAEBF5]"><div className="h-full rounded-full bg-[#7180F5] transition-all" style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }} /></div>
                            </article>;
                        })}</div>
                    </section>
                    <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
                        <h2 className="mb-4 font-semibold text-[#202238]">Recommendations</h2>
                        {suggestions.length ? <div className="flex flex-col gap-3">{suggestions.map((item, index) => <article key={`${item.title}-${index}`} className="flex gap-3 rounded-xl bg-[#F7F7FC] p-4"><span className="material-symbols-outlined mt-0.5 text-[#4752c3] text-[20px]!">lightbulb</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-[#202238]">{item.title || item.category}</h3>{item.priority && <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#66677A]">{item.priority}</span>}</div><p className="mt-1 text-sm leading-5 text-[#5E6070]">{item.description}</p></div></article>)}</div> : strengths.length ? <ul className="flex flex-col gap-2">{strengths.map((item, index) => <li key={index} className="flex gap-2 text-sm leading-5 text-[#5E6070]"><span className="material-symbols-outlined text-emerald-700 text-[18px]!">check_circle</span>{typeof item === 'string' ? item : item.description}</li>)}</ul> : <p className="text-sm text-[#777888]">No recommendations were returned for this analysis.</p>}
                    </section>
                </> : loading ? <section className="rounded-2xl border border-dashed border-[#D8D8E5] bg-white/70 px-6 py-12 text-center"><span className="material-symbols-outlined animate-spin text-4xl text-[#777BC6]">progress_activity</span><p className="mt-3 text-sm text-[#5E6070]">Loading saved analysis…</p></section> : <section className="rounded-2xl border border-dashed border-[#D8D8E5] bg-white/70 px-6 py-12 text-center">
                    <span className="material-symbols-outlined text-4xl text-[#777BC6]">analytics</span>
                    <h2 className="mt-3 font-semibold text-[#202238]">Your analysis will appear here</h2>
                    <p className="mx-auto mt-1 max-w-lg text-sm leading-5 text-[#777888]">Select one of your resumes, then choose Analyze resume to see your score, category breakdown, detected skills, and recommendations.</p>
                </section>}
            </div>
        </main>
    );
};

export default ResumeAnalysis;
