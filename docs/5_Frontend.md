# Frontend Architecture

**Technology:** React 18, Vite, TailwindCSS, React Query (TanStack Query), React Router, Axios

## 1. State Management & Data Fetching (React Query)
Instead of using standard `useEffect` and `useState` to fetch data from the APIs, the project uses **React Query**.
- **Caching**: React Query caches API responses. If you switch from the Dashboard to the Tickets page and back, it shows the cached data instantly while refetching in the background.
- **`useQuery`**: Used for fetching data (e.g., getting the list of tickets).
- **`useMutation`**: Used for modifying data (e.g., creating a ticket, logging in). When a mutation succeeds, we use `queryClient.invalidateQueries()` to tell React Query to wipe its cache and fetch fresh data.

## 2. Axios Interceptors (`api/index.js`)
Axios handles all HTTP requests to the backend. We use **Interceptors** to act like a middleman for all outgoing and incoming requests.
- **Request Interceptor**: Automatically grabs the JWT from `localStorage` and attaches it to the `Authorization` header of every single outgoing request.
- **Response Interceptor**: Listens for incoming responses. If the backend returns a `401 Unauthorized` error (meaning the JWT expired or is invalid), the interceptor automatically clears localStorage and kicks the user back to the `/login` page.

## 3. Authentication Context (`context/AuthContext.jsx`)
React Context provides global state across the entire component tree.
- It stores the currently logged-in `user` object.
- The `login` function saves the JWT and updates the state.
- Components use `const { user } = useAuth()` to conditionally render UI. For example, the Sidebar uses this to decide whether to show "My Tickets" (for customers) or "All Tickets" (for agents).

## 4. Styling (TailwindCSS)
The project utilizes utility-first CSS to build complex, responsive layouts without leaving the JSX.
- **Global Styles (`index.css`)**: Custom classes like `.glass-card` use Tailwind's `@apply` directive to combine multiple utilities (backdrop-blur, border colors, semi-transparent backgrounds) into reusable components.
- **Responsive Design**: Uses Tailwind prefixes like `sm:` and `lg:` to automatically hide table columns on smaller screens to prevent horizontal scrolling.
