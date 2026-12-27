import { useQuery } from "@tanstack/react-query";
import { readServerResponse } from '../utils/notifications';

export default function useResumeHistory() {

    const fetchHistory = async () => {
        const response = await fetch('http://localhost:3000/api/history/history', {
            credentials: 'include',
        });

        return readServerResponse(response, "Failed to fetch history.");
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
