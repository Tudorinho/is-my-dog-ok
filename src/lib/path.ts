/** Links to a page of this site, whatever folder it is served from. */
export const path = (page = ""): string => `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${page}`;
