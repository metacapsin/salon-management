import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFavourite, getFavourites, removeFavourite } from '../../api/customerApi'
import { useCustomer } from '../../customer/CustomerAuthContext'

const KEY = ['public', 'favourites']

// Login wale customer ke pasandida salons. enabled=false (login nahi) to kuch nahi mangta.
export default function useFavourites() {
  const queryClient = useQueryClient()
  const { status } = useCustomer()
  const enabled = status === 'authenticated'
  const query = useQuery({ queryKey: KEY, queryFn: getFavourites, enabled })
  const ids = new Set((query.data ?? []).map((s) => String(s.id)))
  const mutation = useMutation({
    mutationFn: ({ id, on }) => (on ? removeFavourite(id) : addFavourite(id)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  })
  return {
    enabled,
    salons: query.data ?? [],
    loading: query.isLoading,
    error: query.isError,
    isFavourite: (id) => ids.has(String(id)),
    toggle: (id) => mutation.mutate({ id, on: ids.has(String(id)) }),
    busy: mutation.isPending,
  }
}
