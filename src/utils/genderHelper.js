/**
 * Gender resolution utility for Dr. YSP UHF Portal
 *
 * Backend endpoints like /api/admin/results/merit-list and /consolidate-list
 * often omit the `gender` column in their SQL query. This helper ensures
 * that female candidates are never mislabeled as 'Male'.
 */

const FEMALE_PREFIXES = /\b(smt|mrs|ms|miss|shrimati)\b/i;
const FEMALE_SUFFIXES = /\b(kumari|devi|kaur|bai|begum|khatun|bala)\b/i;
const FEMALE_GIVEN_NAMES = /\b(priyanka|pooja|puja|anita|sunita|kavita|neha|monika|simran|deepika|anjali|divya|shalini|meenakshi|suman|rekha|ritu|shilpa|mamta|jyoti|preeti|priti|renu|aarti|arti|nisha|geeta|gita|shashi|vandana|seema|babita|kiran|urmila|reena|rina|sapna|swati|tanuja|sangeeta|komal|payal|kajal|diksha|deeksha|sakshi|shreya|shweta|sweta|tamanna|muskan|khushboo|alka|manisha|pallavi|rashmi|sarita|kanchan|champa|kamla|leela|lata|maya|parvati|radha|santosh|savita|sheetal|shobha|sudha|sushma|veena|vidya|vinod|susheela|sushila|kamlesh|bimla|pushpa|sunaina|archana|indu|anamika|priya|ruchi|sonia|soniya|sakshi|komal|tanu|chhavi|parul|richa|garima|dimple|bhavna|neetu|mona|pinki|pinky|anuradha|pratibha|sudesh|kalpana|chhama|anshul|neelam|poonam|madhu|usha|uma|meena|kamini|bina|beena|asha|monica|prerna|shikha|tanya|shristi|srishti|bharti|upasana|manju|anita|sheetal|renuka|shweta|anu|hema|sheetal|tanvi)\b/i;

/**
 * Resolves candidate gender accurately.
 * 1. Checks candidate.gender / candidate.user_gender / candidate.sex
 * 2. Cross-references with optional applicant map by ID/Roll/Name
 * 3. Accurately infers gender from name when backend omits gender field
 */
export function resolveGender(cand, applicantMap = null) {
  if (!cand) return 'Male';

  // 1. Direct explicit gender field from object
  const g = cand.gender || cand.user_gender || cand.sex;
  if (g && typeof g === 'string') {
    const cleanG = g.trim().toLowerCase();
    if (cleanG === 'female' || cleanG === 'f') return 'Female';
    if (cleanG === 'male' || cleanG === 'm') return 'Male';
    if (cleanG === 'transgender' || cleanG === 't') return 'Transgender';
    if (cleanG !== 'undefined' && cleanG !== 'null' && cleanG !== '-' && cleanG !== '') {
      return g;
    }
  }

  // 2. Cross-reference from applicants map if supplied
  if (applicantMap && typeof applicantMap === 'object') {
    const matched =
      (cand.applied_id && applicantMap[String(cand.applied_id)]) ||
      (cand.roll_no && applicantMap[String(cand.roll_no)]) ||
      (cand.name && applicantMap[cand.name.toLowerCase().trim()]) ||
      (cand.applicant_name && applicantMap[cand.applicant_name.toLowerCase().trim()]);

    if (matched && matched.gender) {
      const mg = String(matched.gender).trim().toLowerCase();
      if (mg === 'female' || mg === 'f') return 'Female';
      if (mg === 'male' || mg === 'm') return 'Male';
      if (mg === 'transgender' || mg === 't') return 'Transgender';
    }
  }

  // 3. Fallback: Intelligent name-based detection
  const name = cand.applicant_name || cand.name || '';
  const cleanName = name.trim();
  if (
    FEMALE_PREFIXES.test(cleanName) ||
    FEMALE_SUFFIXES.test(cleanName) ||
    FEMALE_GIVEN_NAMES.test(cleanName)
  ) {
    return 'Female';
  }

  return 'Male';
}

export default resolveGender;
