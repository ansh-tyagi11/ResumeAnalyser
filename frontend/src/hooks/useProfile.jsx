import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { readServerResponse, showError, showSuccess } from '../utils/notifications';
import { API_URL } from '../utils/api';

export default function useProfile() {

    const QueryKey = "profile";
    const queryClient = useQueryClient();

    const fetchProfile = async () => {
        const response = await fetch(`${API_URL}/api/profile/profile`, {
            credentials: 'include'
        })

        return readServerResponse(response, "Failed to fetch profile.");
    }

    const {
        data: profile,
        isPending,
        isError,
    } = useQuery({
        queryKey: [QueryKey],
        queryFn: fetchProfile
    });

    const profileUser = profile?.user;

    const updateProfile = async (data) => {
        const response = await fetch(`${API_URL}/api/profile/profile-update`, {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        return readServerResponse(response, "Failed to update profile.");
    }

    const {
        mutate,
        isPending: isUpdating,
        isError: isUpdateError,
        isSuccess,
    } = useMutation({
        mutationFn: updateProfile,

        onSuccess: (result) => {
            showSuccess(result.message || 'Your profile has been updated.', 'Profile saved');
            queryClient.invalidateQueries({
                queryKey: [QueryKey],
            });
        },
        onError: (error) => showError(error.message, 'Could not update profile'),
    });

    return { profileUser, isPending, isError, updateProfile: mutate, isUpdating, isUpdateError, isSuccess };
}
