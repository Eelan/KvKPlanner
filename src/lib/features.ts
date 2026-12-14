// Only enable explicitly for builds that should offer account access.
export const loginEnabled = import.meta.env.VITE_ENABLE_LOGIN === 'true';
