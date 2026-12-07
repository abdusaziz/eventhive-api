export type Role = "attendee" | "organizer";

export const USER_ROLE = {
    attendee: "attendee",
    organizer: "organizer"
} as const;

export type IAuthUser = {
    id:number,
    role:string,
    iat:number,
    exp:number
}