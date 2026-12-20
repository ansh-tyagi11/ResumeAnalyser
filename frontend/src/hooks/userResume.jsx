import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export default function useResume() {
    const queryKey = ["resume"];
    const queryClient = useQueryClient();

    const fetchResume = async () => {
        const response = await fetch("http://localhost:3000/api/resumes/getResume", {
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error("Failed to fetch resumes");
        }

        return response.json();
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
        const response = await fetch(`http://localhost:3000/api/resumes/deleteResume/${_id}`, {
            method: "DELETE",
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error("Failed to delete resume");
        }

        return response.json();
    };

    const {
        mutate,
        isPending: isUpdating,
        isError: isUpdateError,
        isSuccess: isUpdateSuccess,
    } = useMutation({
        mutationFn: deleteResume,

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey,
            });
        },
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
