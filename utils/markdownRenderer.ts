import { ResumeData, WorkExperience, Person } from '../types';

const renderHeader = (person: Person): string => {
  let md = `# ${person.name}\n\n`;
  
  const contactParts = [];
  if (person.email) contactParts.push(`[${person.email}](mailto:${person.email})`);
  if (person.telephone) contactParts.push(person.telephone);
  if (person.url) contactParts.push(`[Portfolio](${person.url})`);
  if (person.address?.addressLocality) {
    const loc = [person.address.addressLocality, person.address.addressRegion, person.address.addressCountry]
      .filter(Boolean)
      .join(', ');
    if (loc) contactParts.push(loc);
  }

  if (contactParts.length > 0) {
    md += `${contactParts.join(' • ')}\n\n`;
  }
  
  if (person.sameAs && person.sameAs.length > 0) {
    const links = person.sameAs.map(link => `[${new URL(link).hostname}](${link})`).join(' • ');
    md += `${links}\n\n`;
  }

  return md;
};

const renderSummary = (summary: string | null | undefined): string => {
  if (!summary) return '';
  return `## Professional Summary\n\n${summary}\n\n`;
};

const renderWorkRole = (role: WorkExperience): string => {
  const companyName = role.worksFor.name;
  const companyLoc = role.worksFor.location?.address?.addressLocality 
    ? `, ${role.worksFor.location.address.addressLocality}` 
    : '';
  const dateRange = `${role.startDate || 'Unknown'} — ${role.endDate || 'Present'}`;
  const locType = role.workLocationType ? `(${role.workLocationType})` : '';

  let md = `### ${role.roleName} | **${companyName}**\n`;
  md += `*${dateRange}* | ${companyLoc} ${locType}\n\n`;

  if (role.description) {
    md += `${role.description}\n\n`;
  }

  if (role.responsibilities && role.responsibilities.length > 0) {
    role.responsibilities.forEach(item => {
      md += `- ${item}\n`;
    });
    md += '\n';
  }
  
  return md;
};

export const generateMarkdown = (data: ResumeData): string => {
  let md = "";
  
  // 1. Header
  md += renderHeader(data.person);
  
  // 2. Summary
  md += renderSummary(data.person.summary);
  
  // 3. Work Experience
  if (data.workExperience.length > 0) {
    md += `## Work Experience\n\n`;
    data.workExperience.forEach(role => {
      md += renderWorkRole(role);
    });
  }

  // 4. Warnings (Private note for user, usually hidden in final export but good for editor)
  // We won't render warnings in the public Markdown, only in the UI chips.

  return md.trim();
};
