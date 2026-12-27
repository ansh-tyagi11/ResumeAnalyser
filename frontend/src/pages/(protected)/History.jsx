import React, { useEffect, useMemo, useState } from 'react';
import useResumeHistory from '../../hooks/useResumeHistory';
import { useNavigate } from 'react-router';
import { showError } from '../../utils/notifications';

const History = () => {
    const navigate = useNavigate();
    const {
        history = [],
        isHistoryPending: loading,
        isHistoryError: error,
    } = useResumeHistory();
    const [search, setSearch] = useState('');

    useEffect(() => {
        if (error) showError('Could not load your analysis history.', 'History unavailable');
    }, [error]);

    const filteredResumes = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        if (!normalizedSearch) {
            return history;
        }

        return history.filter((resume) =>
            [resume.resumeName, resume.analysisType, resume.status]
                .filter(Boolean)
                .some((value) =>
                    String(value).toLowerCase().includes(normalizedSearch)
                )
        );
    }, [history, search]);

    return (
        <main className="box-border min-h-screen w-full min-w-0 overflow-x-hidden bg-radial from-[#FAF8FF] to-[#E1E0FF]/30 px-4 pb-4 pt-[calc(10vh+1.5rem)] pl-[calc(4rem+1rem)] sm:px-8 sm:pb-8 sm:pl-[calc(4rem+2rem)] lg:pl-[calc(20vw+4rem)] lg:pr-16">
            <div className="flex flex-col pt-4 sm:px-5 sm:pt-8 lg:px-10">
                <section className="flex flex-col justify-between gap-6 pb-8 sm:pb-12 lg:flex-row lg:items-end">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl font-bold leading-9 tracking-[-0.75px] text-[#1A1B20] sm:text-[30px]">
                            History
                        </h1>
                        <p className="text-base leading-6 text-[#454653]">
                            View your previous analyses.
                        </p>
                    </div>

                    <label className="flex w-full items-center gap-1 rounded-xl bg-white pl-2 shadow-sm lg:w-80">
                        <span className="material-symbols-outlined text-[#454653]">search</span>
                        <input
                            type="search"
                            name="search"
                            id="search"
                            className="w-full py-3.5 pr-4 text-base text-[#454653] placeholder:text-base focus:outline-none"
                            placeholder="Search history..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </label>
                </section>

                <section className="custom-scrollbar overflow-x-auto rounded-xl bg-white shadow-sm">
                    <table className="w-full min-w-215 table-auto text-left">
                        <thead>
                            <tr className="border-b border-[#E3E1EB] bg-[#f4f3fa] text-[13px] font-semibold uppercase leading-5 tracking-[0.38px] text-[#454653] sm:text-[15px]">
                                <th className="whitespace-nowrap px-6 py-4">Resume</th>
                                <th className="whitespace-nowrap px-6 py-4">Type</th>
                                <th className="whitespace-nowrap px-6 py-4">Score</th>
                                <th className="whitespace-nowrap px-6 py-4">Date</th>
                                <th className="whitespace-nowrap px-6 py-4">Action</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[#E3E1EB]">
                            {filteredResumes.map((resume) => {
                                const failed =
                                    String(resume.status ?? '').toLowerCase() === 'failed';

                                const analysisDate = resume.analysisDate
                                    ? new Date(resume.analysisDate).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        timeZone: 'UTC',
                                    })
                                    : '—';

                                const hasScore = Number.isFinite(Number(resume.score));

                                return (
                                    <tr key={resume._id ?? resume.id}>
                                        <td className="px-6 py-4 align-middle">
                                            <div className="flex items-center gap-4">
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E1E0FF] text-[#4648d4]">
                                                    <span className="material-symbols-outlined">picture_as_pdf</span>
                                                </span>
                                                <div className="flex min-w-0 flex-col">
                                                    <span className="whitespace-nowrap text-base font-semibold leading-6 text-[#1A1B20]">
                                                        {resume.resumeName ?? '—'}
                                                    </span>
                                                    <span className="whitespace-nowrap text-[11px] font-semibold leading-4 tracking-[0.33px] text-[#454653]">
                                                        {resume.status ?? '—'}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-6 py-4 align-middle">
                                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EFEDF4] px-3 py-1.5 text-sm text-[#454653]">
                                                <span className="h-2 w-2 rounded-full bg-[#4752c3]" />
                                                {resume.analysisType ?? '—'}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 align-middle">
                                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                                                <span className="flex items-baseline">
                                                    <span className="text-[22px] font-bold leading-7 text-[#4752c3]">
                                                        {hasScore ? resume.score : '—'}
                                                    </span>
                                                    {hasScore && (
                                                        <span className="text-sm leading-5 tracking-[0.14px] text-[#454653]">
                                                            /100
                                                        </span>
                                                    )}
                                                </span>
                                                <span
                                                    className={`material-symbols-outlined text-[16px]! leading-none ${failed ? 'text-red-600' : 'text-[#4752c3]'
                                                        }`}
                                                >
                                                    {failed ? 'error' : 'verified'}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-6 py-4 align-middle text-[#454653]">
                                            {analysisDate}
                                        </td>

                                        <td className="px-6 py-4 align-middle">
                                            <button
                                                disabled={
                                                    failed ||
                                                    String(resume.analysisType ?? '')
                                                        .trim()
                                                        .toLowerCase() === 'job match'
                                                }
                                                onClick={() => {
                                                    const recordId = resume._id ?? resume.id;
                                                    if (recordId) {
                                                        navigate(
                                                            `/resume-analysis?id=${encodeURIComponent(recordId)}`
                                                        );
                                                    }
                                                }}
                                                className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#E1E0FF] px-5 py-2 text-[#07006c] transition-colors hover:bg-[#d3d1ff] hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <span className="text-[15px] font-semibold leading-5 tracking-[0.15px]">
                                                    View
                                                </span>
                                                <span className="material-symbols-outlined text-[20px]!">
                                                    arrow_forward
                                                </span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}

                            {!loading && filteredResumes.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="px-6 py-10 text-center text-[#454653]"
                                    >
                                        {error ? 'Unable to load history.' : 'No history found.'}
                                    </td>
                                </tr>
                            )}

                            {loading && (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="px-6 py-10 text-center text-[#454653]"
                                    >
                                        Loading history...
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </section>
            </div>
        </main>
    );
};

export default History;
