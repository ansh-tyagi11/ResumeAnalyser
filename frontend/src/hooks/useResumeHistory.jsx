import { useQuery } from "@tanstack/react-query";

export default function useResumeHistory() {

    const fetchHistory = async () => {
        const response = await fetch('http://localhost:3000/api/history/history', {
            credentials: 'include',
        });

        if (!response.ok) {
            throw new Error("Failed to fetch History");
        }
        return response.json();
    };

    const {
        data,
        isPending,
        isError,
    } = useQuery({
        queryKey: ["history"],
        queryFn: fetchHistory,
    });

    return {
        history: data,
        isHistoryPending: isPending,
        isHistoryError: isError,
    };
}
