import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { authClient } from '../lib/auth';
function ScopedCache({children}:{children:ReactNode}) {
 const [queryClient]=useState(()=>new QueryClient());
 return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
export function Provider({children}:{children:ReactNode}) {
 const session=authClient.useSession();
 return <ScopedCache key={session.data?.user.id??'public'}>{children}</ScopedCache>;
}
