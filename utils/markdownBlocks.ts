import { ResumeData, WorkExperience } from '../types';

/**
 * Block types available for resume composition.
 */
export type BlockType = 'header' | 'summary' | 'experience' | 'education' | 'skills' | 'certifications' | 'divider';

/**
 * Default layout for resume markdown generation.
 */
export const DEFAULT_LAYOUT: BlockType[] = [
    'header',
    'summary',
    'divider',
    'experience',
    'divider',
    'education',
    'divider',
    'skills',
    'certifications',
];

// ============================================================================
// Block Renderers
// ============================================================================

/**
 * Renders the header block with name and contact info.
 */
const renderHeader = (data: ResumeData): string => {
    const { person } = data;
    let md = `# ${person.name}\n\n`;

    const contact: string[] = [];
    if (person.email) contact.push(`[${person.email}](mailto:${person.email})`);
    if (person.telephone) contact.push(person.telephone);
    if (person.url) contact.push(`[Website](${person.url})`);
    if (person.address?.addressLocality) {
        const loc = [person.address.addressLocality, person.address.addressRegion]
            .filter(Boolean)
            .join(', ');
        if (loc) contact.push(loc);
    }

    if (contact.length > 0) {
        md += contact.join(' • ') + '\n\n';
    }

    if (person.sameAs && person.sameAs.length > 0) {
        const links = person.sameAs.map(url => {
            try {
                return `[${new URL(url).hostname}](${url})`;
            } catch {
                return `[Link](${url})`;
            }
        });
        md += links.join(' • ') + '\n\n';
    }

    return md;
};

/**
 * Renders the professional summary block.
 */
const renderSummary = (data: ResumeData): string => {
    const summary = data.person.summary;
    if (!summary || summary === 'null') return '';
    return `## Summary\n\n${summary}\n\n`;
};

/**
 * Renders a single work experience entry.
 */
const renderRole = (role: WorkExperience): string => {
    const company = role.worksFor.name;
    const dates = `${role.startDate || 'Unknown'} – ${role.endDate || 'Present'}`;

    let md = `### ${role.roleName}\n`;
    md += `**${company}** | ${dates}\n\n`;

    if (role.description) {
        md += `${role.description}\n\n`;
    }

    if (role.responsibilities.length > 0) {
        role.responsibilities.forEach(item => {
            md += `- ${item}\n`;
        });
        md += '\n';
    }

    return md;
};

/**
 * Renders the work experience section.
 */
const renderExperience = (data: ResumeData): string => {
    if (data.workExperience.length === 0) return '';

    let md = `## Experience\n\n`;
    data.workExperience.forEach(role => {
        md += renderRole(role);
    });
    return md;
};

/**
 * Renders the education section.
 */
const renderEducation = (data: ResumeData): string => {
    if (!data.education || data.education.length === 0) return '';

    let md = `## Education\n\n`;
    data.education.forEach(edu => {
        const degree = [edu.degree, edu.field].filter(Boolean).join(' in ');
        md += `### ${edu.institution}\n`;
        if (degree) md += `${degree}`;
        if (edu.graduationDate) md += ` | ${edu.graduationDate}`;
        md += '\n\n';
    });
    return md;
};

/**
 * Renders the skills section as a comma-separated list.
 */
const renderSkills = (data: ResumeData): string => {
    if (!data.skills || data.skills.length === 0) return '';
    return `## Skills\n\n${data.skills.join(' • ')}\n\n`;
};

/**
 * Renders the certifications section.
 */
const renderCertifications = (data: ResumeData): string => {
    if (!data.certifications || data.certifications.length === 0) return '';

    let md = `## Certifications\n\n`;
    data.certifications.forEach(cert => {
        md += `- ${cert}\n`;
    });
    return md + '\n';
};

/**
 * Renders a horizontal divider.
 */
const renderDivider = (): string => {
    return '---\n\n';
};

// ============================================================================
// Block Registry
// ============================================================================

const blockRenderers: Record<BlockType, (data: ResumeData) => string> = {
    header: renderHeader,
    summary: renderSummary,
    experience: renderExperience,
    education: renderEducation,
    skills: renderSkills,
    certifications: renderCertifications,
    divider: renderDivider,
};

/**
 * Composes markdown from resume data using a specified layout.
 * @param layout Array of block types in render order
 * @param data Resume data to render
 * @returns Complete markdown string
 */
export const composeMarkdown = (layout: BlockType[], data: ResumeData): string => {
    return layout
        .map(blockType => blockRenderers[blockType](data))
        .filter(content => content.trim().length > 0)
        .join('')
        .trim();
};

/**
 * Generates markdown using the default layout.
 * Drop-in replacement for the old generateMarkdown function.
 */
export const generateMarkdown = (data: ResumeData): string => {
    return composeMarkdown(DEFAULT_LAYOUT, data);
};

/**
 * Gets the list of available block types.
 */
export const getAvailableBlocks = (): BlockType[] => {
    return Object.keys(blockRenderers) as BlockType[];
};
