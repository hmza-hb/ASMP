/** Same campus list as the admin app. Workspaces still come from Supabase per city. */
export const NUML_CAMPUSES = [
  { city: "Islamabad", label: "Islamabad", subtitle: "Main campus" },
  { city: "Lahore", label: "Lahore", subtitle: "Regional campus" },
  { city: "Karachi", label: "Karachi", subtitle: "Regional campus" },
  { city: "Multan", label: "Multan", subtitle: "Regional campus" },
  { city: "Faisalabad", label: "Faisalabad", subtitle: "Regional campus" },
  { city: "Peshawar", label: "Peshawar", subtitle: "Regional campus" },
  { city: "Hyderabad", label: "Hyderabad", subtitle: "Regional campus" },
  { city: "Quetta", label: "Quetta", subtitle: "Regional campus" },
] as const;

export type NumlCampusCity = (typeof NUML_CAMPUSES)[number]["city"];