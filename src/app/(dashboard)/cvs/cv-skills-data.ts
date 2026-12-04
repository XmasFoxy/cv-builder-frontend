import { gql } from "@apollo/client";

import type { Viewer } from "@/lib/current-employee";

import type { EmployeeSkill, SkillCategory } from "../employees/[employeeId]/employee-profile-data";
import { loadOwnedCv, queryOwnedCv } from "./cv-details-data";
import { cvSkillsHref, type CvsQuery } from "./cvs-url";

const CV_SKILL_STATE = gql`
  fragment CvSkillState on Cv {
    id
    skills { name categoryId mastery }
    user {
      id
      profile { skills { name categoryId mastery } }
    }
  }
`;

const CV_SKILLS = gql`
  query EmployeeCvSkills($id: ID!) {
    cv(cvId: $id) {
      name
      ...CvSkillState
    }
    me { id role }
    skillCategories { id name order }
  }
  ${CV_SKILL_STATE}
`;

const CV_SKILLS_FOR_MUTATION = gql`
  query EmployeeCvSkillsForMutation($id: ID!) {
    cv(cvId: $id) { ...CvSkillState }
    me { id role }
  }
  ${CV_SKILL_STATE}
`;

type CvSkillState = {
  cv: {
    id: string;
    skills: EmployeeSkill[];
    user: { id: string; profile: { skills: EmployeeSkill[] } } | null;
  };
  me: Viewer;
};

type CvSkillsResponse = CvSkillState & {
  cv: { name: string };
  skillCategories: SkillCategory[];
};

export function loadCvSkillState(id: string, token: string) {
  return loadOwnedCv<CvSkillState>(id, token, CV_SKILLS_FOR_MUTATION);
}

export async function getCvSkills(id: string, query: CvsQuery) {
  const data = await queryOwnedCv<CvSkillsResponse>(id, cvSkillsHref(id, query), CV_SKILLS);
  if (!data?.cv.user) return null;
  return {
    id: data.cv.id,
    name: data.cv.name,
    skills: data.cv.skills,
    ownerSkills: data.cv.user.profile.skills,
    categories: data.skillCategories,
  };
}
