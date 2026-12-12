import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export default function useResume() {
    const QueryKey = "resume";
    const queryClient = useQueryClient();

    const fetchResume = async () => {
        const response = await fetch("http://localhost:3000/api/resumes/getResume", {
            credentials: 'include',
        })
        if (!response.ok) {
            throw new Error("Failed to fetch resume");
        }
        return response.json();
    }

    const {
        data,
        isPending,
        isError,
    } = useQuery({
        queryKey: [QueryKey],
        queryFn: fetchResume,
    })



    const updateResumes = async (_id) => {
        const response = await fetch(`http://localhost:3000/api/resumes/deleteResume/${_id}`, {
            method: "DELETE",
            credentials: 'include'
        })
    }

    const {
        mutate,
        isPending: isUpdating,
        isError: isUpdateError,
        isSucess,
    } = useMutation({
        mutationFn: updateResumes,

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [QueryKey]
            })
        }
    });

    return { data, isPending, isError, isUpdating, isUpdateError, isSucess, updateResumes: mutate };
}