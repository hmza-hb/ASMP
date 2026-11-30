/** Same catalog as the admin app (HoD onboarding). */
export type DepartmentMaster = {
  name: string;
  code: string;
  slug: string;
  defaultProgram: {
    name: string;
    code: string;
  };
};

export const DEPARTMENT_MASTER: DepartmentMaster[] = [
  {
    name: "Computer Science",
    code: "CS",
    slug: "computer-science",
    defaultProgram: { name: "BS Computer Science", code: "BSCS" },
  },
  {
    name: "Management Sciences",
    code: "MS",
    slug: "management-sciences",
    defaultProgram: { name: "BBA", code: "BBA" },
  },
  {
    name: "English",
    code: "ENG",
    slug: "english",
    defaultProgram: { name: "BS English", code: "BSENG" },
  },
  {
    name: "Psychology",
    code: "PSY",
    slug: "psychology",
    defaultProgram: { name: "BS Psychology", code: "BSPSY" },
  },
];