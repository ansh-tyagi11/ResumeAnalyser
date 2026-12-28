import { useQuery } from "@tanstack/react-query";
import { readServerResponse } from '../utils/notifications';
import { API_URL } from '../utils/api';

export default function useResumeHistory() {

    const fetchHistory = async () => {
        const response = await fetch(`${API_URL}/api/history/history`, {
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
