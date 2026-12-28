import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { readServerResponse, showError, showSuccess } from '../utils/notifications';
import { API_URL } from '../utils/api';

export default function useResume() {
    const queryKey = ["resume"];
    const queryClient = useQueryClient();

    const fetchResume = async () => {
        const response = await fetch(`${API_URL}/api/resumes/getResume`, {
            credentials: "include",
        });

        return readServerResponse(response, "Failed to fetch resumes.");
    };

    const {
        data,
        isPending,
        isError,
        refetch,
    } = useQuery({
        queryKey,
        queryFn: fetchResume,
    });

    const deleteResume = async (_id) => {
        const response = await fetch(`${API_URL}/api/resumes/deleteResume/${_id}`, {
            method: "DELETE",
            credentials: "include",
        });

        return readServerResponse(response, "Failed to delete resume.");
    };

    const {
        mutate,
        isPending: isUpdating,
        isError: isUpdateError,
        isSuccess: isUpdateSuccess,
    } = useMutation({
        mutationFn: deleteResume,

        onSuccess: (result) => {
            showSuccess(result.message, 'Resume deleted');
            queryClient.invalidateQueries({
                queryKey,
            });
        },
        onError: (error) => showError(error.message, 'Could not delete resume'),
    });

    const refreshResumes = () => {
        return queryClient.invalidateQueries({
            queryKey,
        });
    };

    return {
        data,
        isPending,
        isError,
        refreshResumes,
        isUpdating,
        isUpdateError,
        isUpdateSuccess,
        updateResumes: mutate,
    };
}
