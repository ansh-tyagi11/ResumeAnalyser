import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthProvider';
import useResume from '../../hooks/userResume';
import useResumeHistory from '../../hooks/useResumeHistory';
import { showError } from '../../utils/notifications';

const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently';

const Dashboard = () => {
    const { user } = useAuth();
    const { data, isPending, isError } = useResume();
    const { history = [], isHistoryPending, isHistoryError } = useResumeHistory();
    const resumes = Array.isArray(data?.resumes) ? data.resumes : [];
    const completed = useMemo(() => history.filter((item) => String(item.status).toLowerCase() === 'completed'), [history]);
    const scored = completed.filter((item) => Number.isFinite(Number(item.score)));
    const average = scored.length ? Math.round(scored.reduce((sum, item) => sum + Number(item.score), 0) / scored.length) : null;
    const stats = [
        { label: 'Average analysis score', icon: 'grade', value: average ?? '—', suffix: average === null ? '' : '/100' },
        { label: 'Completed analyses', icon: 'fact_check', value: completed.length },
        { label: 'Total resumes', icon: 'description', value: resumes.length },
        { label: 'Job matches', icon: 'track_changes', value: history.filter((item) => item.analysisType === 'Job Match').length },
    ];

    useEffect(() => {
        if (isError) showError('Could not load your resumes. Refresh to try again.', 'Dashboard data unavailable');
    }, [isError]);
    useEffect(() => {
        if (isHistoryError) showError('Could not load your analysis activity.', 'History unavailable');
    }, [isHistoryError]);

    return (
        <main className="box-border min-h-screen w-full min-w-0 overflow-x-hidden bg-radial from-[#FAF8FF] to-[#E1E0FF]/30 px-4 pb-8 pt-[calc(10vh+1.5rem)] pl-[calc(4rem+1rem)] sm:px-8 sm:pb-8 sm:pl-[calc(4rem+2rem)] lg:pl-[calc(20vw+4rem)] lg:pr-16">
            <div className="flex flex-col gap-6 pb-6 sm:gap-9">
                <section className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold leading-8 tracking-[-0.7px] text-[#1A1B20] sm:text-[28px]">Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
                        <p className="text-[15px] leading-6 text-[#454653]">Your resume workspace at a glance.</p>
                    </div>
                    <Link to="/my-resumes" className="inline-flex items-center gap-2 rounded-lg bg-[#4752C3] px-4 py-3 text-sm font-semibold text-white"><span className="material-symbols-outlined text-[19px]!">upload_file</span>Manage resumes</Link>
                </section>

                <section className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
                    {stats.map((stat) => <article key={stat.label} className="flex min-w-0 flex-col justify-between gap-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
                        <div className="flex items-start justify-between gap-3"><span className="text-[16px] font-medium leading-6 text-[#454653]">{stat.label}</span><span className="material-symbols-outlined shrink-0 rounded-lg bg-[#EFEDF4] p-1 text-[#4752C3]">{stat.icon}</span></div>
                        <div className="flex items-baseline gap-1"><span className="text-[32px] font-bold leading-10 text-[#1A1B20]">{isPending || isHistoryPending ? '…' : stat.value}</span>{stat.suffix && <span className="text-lg font-medium text-[#454653]">{stat.suffix}</span>}</div>
                    </article>)}
                </section>

                <section className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-4"><h2 className="text-xl font-semibold text-[#1A1B20]">Your resumes</h2><Link to="/my-resumes" className="text-sm font-semibold text-[#4752C3]">View all</Link></div>
                    {isPending ? <div className="rounded-xl bg-white p-6 text-sm text-[#454653]">Loading resumes…</div> : resumes.length ? <div className="flex flex-col gap-2">{resumes.slice(0, 4).map((resume) => <article key={resume._id} className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="flex min-w-0 items-center gap-3"><span className="material-symbols-outlined rounded-lg bg-[#EEF0FF] p-3 text-[#4752C3]">description</span><div className="min-w-0"><p className="truncate font-semibold text-[#1A1B20]">{resume.originalFileName || resume.title || 'Untitled resume'}</p><p className="text-sm text-[#666778]">{resume.lastAnalyzed ? `Last analyzed ${dateLabel(resume.lastAnalyzed)}` : `Uploaded ${dateLabel(resume.createdAt)}`}</p></div></div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">{Number.isFinite(Number(resume.score)) && resume.score !== null && <span className="rounded-full bg-[#E1E0FF] px-3 py-1 text-sm font-bold text-[#07006C]">{resume.score}/100</span>}<Link to={`/resume-analysis/${resume._id}`} className="rounded-lg bg-[#F1F1FF] px-4 py-2 text-sm font-semibold text-[#303B9D]">View analysis</Link></div>
                    </article>)}</div> : <div className="rounded-xl bg-white p-6 text-center shadow-sm"><p className="font-semibold text-[#1A1B20]">No resumes yet</p><p className="mt-1 text-sm text-[#666778]">Upload your resume to get an ATS and content review.</p><Link to="/my-resumes" className="mt-4 inline-flex rounded-lg bg-[#4752C3] px-4 py-2 text-sm font-semibold text-white">Upload a resume</Link></div>}
                </section>

                <section className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-4"><h2 className="text-xl font-semibold text-[#1A1B20]">Recent activity</h2><Link to="/history" className="text-sm font-semibold text-[#4752C3]">Full history</Link></div>
                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">{isHistoryPending ? <p className="p-5 text-sm text-[#666778]">Loading activity…</p> : history.length ? history.slice(0, 5).map((item) => <div key={item._id || item.id} className="flex flex-col gap-2 border-b border-[#EEEFF5] p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"><div className="flex min-w-0 items-center gap-3"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${String(item.status).toLowerCase() === 'failed' ? 'bg-rose-500' : 'bg-[#4752C3]'}`} /><p className="min-w-0 truncate text-sm text-[#1A1B20]"><span className="font-semibold">{item.analysisType || 'Analysis'}</span> · {item.resumeName || 'Resume'}</p></div><div className="flex items-center gap-3 pl-5 text-sm text-[#666778]"><span>{dateLabel(item.analysisDate || item.createdAt)}</span>{String(item.status).toLowerCase() === 'completed' && Number.isFinite(Number(item.score)) && <span className="font-semibold text-[#303B9D]">{item.score}/100</span>}<span className="capitalize">{item.status || 'Completed'}</span></div></div>) : <p className="p-6 text-sm text-[#666778]">No analyses yet. Your resume reviews and job matches will appear here.</p>}</div>
                </section>
            </div>
        </main>
    );
};

export default Dashboard;
