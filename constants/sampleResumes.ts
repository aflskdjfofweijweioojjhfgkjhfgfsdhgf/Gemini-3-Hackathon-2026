/**
 * Sample resume texts for the UploadPage "Try a sample" feature.
 *
 * Each sample is a realistic resume formatted as plain text, themed
 * around Lord of the Rings characters but written in a professional,
 * business-appropriate style. Users can load these to explore the
 * platform without needing their own resume on hand.
 */

export interface SampleResume {
    /** Display label for the button, e.g. "Gandalf the Gray" */
    label: string;
    /** Emoji or icon hint rendered beside the label */
    emoji: string;
    /** Full plain-text resume content */
    text: string;
}

export const SAMPLE_RESUMES: SampleResume[] = [
    {
        label: 'Gandalf the Gray',
        emoji: '🧙',
        text: `GANDALF GRAY
gandalf.gray@istari-consulting.me | (555) 462-7201 | Middle-earth
LinkedIn: linkedin.com/in/gandalf-gray | Portfolio: istari.me/gandalf

PROFESSIONAL SUMMARY
Seasoned strategic advisor and crisis management specialist with over 2,000 years of cross-functional leadership experience. Proven track record of assembling high-performance teams under extreme constraints, driving multi-phase initiatives from inception to completion, and delivering results in high-stakes, time-sensitive environments. Known for exceptional stakeholder communication and an unwavering commitment to long-term organizational resilience.

WORK EXPERIENCE

Senior Strategic Advisor | The White Council | Third Age 2463 – Present
• Advised a cross-functional leadership council on emerging threats to organizational stability across all western regions
• Led a 9-person cross-disciplinary task force through a high-risk, multi-quarter initiative with zero budget, achieving primary objective within 13 months
• Developed and presented intelligence briefings to C-suite stakeholders including heads of state in Rivendell, Lothlórien, and Gondor
• Identified and escalated a critical insider threat (Saruman) that prevented catastrophic supply chain compromise
• Mentored emerging leaders (Aragorn, Faramir) resulting in successful leadership transitions in two major territories

Independent Consultant — Threat Assessment & Diplomacy | Self-Employed | Third Age 1000 – 2463
• Conducted field research across 15+ regions, producing actionable intelligence on geopolitical risks and stakeholder alignment
• Negotiated a coalition agreement between 7 historically adversarial factions (Elves, Dwarves, Men, and Hobbits) for a joint venture
• Delivered keynote presentations and fireworks displays at major industry events including Bilbo's Farewell Conference (TA 3001)
• Managed a high-value asset (the One Ring) through a complex chain-of-custody transition with full compliance and zero loss

Visiting Scholar — Applied Pyrotechnics | The Shire Institute of Celebrations | Third Age 2900 – 3001
• Designed and executed large-scale pyrotechnic installations for major community events, achieving 100% attendee satisfaction
• Pioneered novel smoke-ring techniques that became industry standard across the Shire region
• Published informal field notes on Halfling resilience — later cited in strategic planning for the Fellowship Initiative

EDUCATION

Master of Applied Wisdom & Arcane Strategy | Valinor Academy of the Maiar | Before the First Age
• Specialized in elemental command, strategic foresight, and crisis intervention
• Thesis: "Flame Imperishability and Its Applications to Organizational Resilience"
• Recipient of the Manwë Fellowship for Distinguished Service

SKILLS
Strategic Planning & Execution | Crisis Management | Stakeholder Communication | Coalition Building | Executive Mentoring | Threat Intelligence | Public Speaking | Pyrotechnic Engineering | Cross-cultural Negotiation | Bridging (literal and metaphorical)

CERTIFICATIONS
• Certified Bearer of Narya, the Ring of Fire (lifetime credential)
• Valinor-Accredited Istari (Order of Wizards, Class of Five)
• Middle-earth Wilderness Survival — Advanced (Radagast School of Fieldwork)

REFERENCES
Available upon request. Please do not contact Saruman.`,
    },
    {
        label: 'Gandalf the White',
        emoji: '🪄',
        text: `GANDALF WHITE
gandalf.white@reformed-istari.me | (555) 462-7202 | Minas Tirith, Gondor
LinkedIn: linkedin.com/in/gandalf-white | Portfolio: istari.me/gandalf-v2

PROFESSIONAL SUMMARY
Transformational executive leader and organizational turnaround specialist with a demonstrated ability to rebuild from zero. After a career-defining setback (fell off a bridge, fought a Balrog, technically died), returned stronger with upgraded authority, a new title, and a mandate to restructure the entire western alliance. Specializes in large-scale change management, military strategy, and inspiring teams to achieve what they believed was impossible.

WORK EXPERIENCE

Chief Strategy Officer — Allied Forces of the West | United Free Peoples | Third Age 3019
• Orchestrated the defense of Minas Tirith against a 200,000-unit hostile force, resulting in a decisive strategic victory
• Managed rapid rebranding from "Gandalf the Gray" to "Gandalf the White" — achieved 100% stakeholder recognition within 48 hours
• Served as interim head of the Istari Order following predecessor's termination for cause (Saruman, corporate espionage)
• Coordinated a multi-front diversionary strategy at the Black Gate, enabling a small ops team to achieve the primary mission objective
• Delivered a post-crisis keynote at the Coronation of Aragorn II, attended by 10,000+ cross-regional stakeholders

Senior Strategic Advisor | The White Council | Third Age 2463 – 3019
• Led the Fellowship of the Ring — a lean, cross-functional strike team with representatives from four species and zero HR support
• Navigated the team through Moria (underground operations), Lothlórien (allied territory), and Mordor-adjacent zones under active threat conditions
• Achieved primary project deliverable (Ring destruction) despite losing 33% of team to attrition and one unplanned resurrection (self)
• Built consensus among historically siloed departments (Rohan, Gondor, Rivendell) to converge on a unified strategic roadmap

Director of Organizational Revival | Kingdom of Rohan (Turnaround Engagement) | Third Age 3019
• Released CEO (King Théoden) from a hostile takeover by a competing entity (Saruman) using a combination of executive coaching and direct intervention
• Rebuilt Rohan's defensive posture from near-collapse to battle-ready in under 72 hours
• Advised leadership on the Helm's Deep engagement — 300 defenders vs. 10,000 attackers — resulting in a successful hold-and-reinforce outcome

EDUCATION

Doctorate of Transcendence & Renewal | Valinor Academy of the Maiar | Age Undisclosed
• Dissertation: "Death, Rebirth, and Replatforming: A Framework for Post-Catastrophic Leadership"
• Summa Cum Laude — upgraded from Gray to White classification upon re-enrollment

Master of Applied Wisdom & Arcane Strategy | Valinor Academy of the Maiar | Before the First Age
• Original credential carried forward through resurrection event
• Additional post-reboot modules in Advanced Light Projection and Mounted Combat (Shadowfax Integration)

SKILLS
Organizational Turnaround | Executive Leadership | Change Management | Military Strategy | Siege Defense | Post-Mortem Analysis (literal) | Team Building Under Fire | Inspirational Public Address | Light-Based Crowd Control | Horse Whispering

CERTIFICATIONS
• Promoted Bearer of Narya, Ring of Fire (retained through death and resurrection)
• White-Level Istari Clearance (highest tier, post-reorg)
• Certified Eagle Coordinator — Air Evacuation & Tactical Extraction (Gwaihir Division)
• Advanced Mounted Combat — Shadowfax-Class (no saddle, no bridle, no problem)

PUBLICATIONS & SPEAKING
• "You Shall Not Pass: Setting Boundaries in High-Pressure Stakeholder Negotiations" — Keynote, Battle of the Bridge of Khazad-dûm
• "Run, You Fools: When to Delegate and When to Sacrifice" — Leadership Panel, White Council Annual Summit
• "A Wizard Is Never Late: Time Management for Senior Executives" — TED-style Talk, Hobbiton Innovation Forum

REFERENCES
Aragorn II Elessar, King of Gondor — available on request
Éomer, King of Rohan — available on request
Shadowfax (non-verbal reference, but very expressive)`,
    },
    {
        label: 'Smaug',
        emoji: '🐉',
        text: `SMAUG
smaug@dragonfire-capital.me | (555) 738-2847 | The Lonely Mountain, Erebor
LinkedIn: linkedin.com/in/smaug-the-magnificent

PROFESSIONAL SUMMARY
High-net-worth asset management professional with 171 years of uninterrupted portfolio protection experience. Expert in physical asset security, hostile acquisition, and territorial consolidation. Managed a single-client portfolio valued at an estimated 100 billion gold pieces with zero unauthorized withdrawals (until Q4 TA 2941). Known for an intimidating negotiation style and exceptional attention to inventory detail — can detect a single missing cup from a collection of 500,000+ items.

WORK EXPERIENCE

Chief Investment Officer & Sole Proprietor | Dragonfire Capital Holdings (Erebor) | Third Age 2770 – 2941
• Acquired and consolidated 100% of Erebor's treasury assets in a single decisive hostile takeover, displacing the incumbent (Thrór, King Under the Mountain)
• Maintained a 0.00% loss rate on managed assets for 171 consecutive years — industry-leading performance
• Developed a proprietary security system requiring zero technology (self as deterrent), reducing overhead costs to nil
• Conducted periodic portfolio audits using photographic memory and scent-based tracking of precious metals
• Successfully repelled 14 unauthorized access attempts by Dwarven recovery parties, mercenary groups, and one team of adventurers (initially)
• Negotiated with the burglar Bilbo Baggins — identified the threat vector but underestimated the hedging strategy

Senior Acquisitions Specialist | Freelance (Northern Waste) | Third Age 2500 – 2770
• Evaluated prospective target holdings across the north, selecting Erebor for its superior asset density and defensive topology
• Conducted competitive analysis of existing dragon-occupied territories (Withered Heath, Grey Mountains) and determined market saturation
• Established personal brand as "The Magnificent" and "The Chiefest and Greatest of Calamities" — strong name recognition across all demographics

Junior Firebreather | Withered Heath Dragon Collective | Third Age 2200 – 2500
• Completed foundational training in aerial combat, fire projection, and hoard valuation
• Graduated top of cohort in treasure appraisal and gemstone identification
• Early career highlight: first successful smelting of a mithril-inlaid vault door (age 47)

EDUCATION

Master of Applied Avarice & Portfolio Defense | Withered Heath School of Draconic Finance | Third Age 2200
• Concentration in Hard Asset Management, Geological Vault Design, and Intimidation Theory
• Thesis: "Sleeping on Your Assets: A Passive Strategy for Long-Term Wealth Preservation"

SKILLS
Asset Protection | Portfolio Valuation | Hostile Negotiation | Aerial Reconnaissance | Fire Projection (industrial scale) | Armored Defense | Gemstone Authentication | Scent Tracking | Psychological Warfare | Inventory Management (photographic recall)

CERTIFICATIONS
• Licensed Fire-Breather, Class V (maximum destructive output)
• Certified Hoard Appraiser — Draconic Institute of Precious Metals
• Advanced Aerial Combat — Withered Heath Flight Academy

NOTABLE ACHIEVEMENTS
• Largest single-event asset acquisition in Middle-earth history (Fall of Erebor, TA 2770)
• Named "Chiefest and Greatest of Calamities" by Dale Chamber of Commerce (involuntary award)
• Zero insurance claims filed in 171-year tenure (no insurer would underwrite the policy)

REFERENCES
Bilbo Baggins — adversarial reference, will confirm negotiation skills
Bard the Bowman — available on request (Note: relationship ended poorly)`,
    },
    {
        label: 'Sauron',
        emoji: '👁️',
        text: `SAURON
sauron@mordor-industries.me | (555) 666-0001 | Barad-dûr, Mordor
LinkedIn: linkedin.com/in/sauron-dark-lord

PROFESSIONAL SUMMARY
Visionary executive and industrial-scale operations leader with multi-age experience in organizational design, large-scale manufacturing, supply chain management, and workforce optimization. Built and led the largest vertically integrated operation in Middle-earth history, managing 250,000+ direct reports across multiple species divisions (Orcs, Uruk-hai, Trolls, Haradrim, Easterlings). Recognized for bold strategic vision, relentless execution, and an ability to recover from total organizational destruction — twice.

WORK EXPERIENCE

Chief Executive Officer | Mordor Industries (Barad-dûr HQ) | Second Age 3320 – Third Age 3019
• Designed and built Barad-dûr, a 1,400-foot corporate headquarters with integrated surveillance infrastructure (the Eye) — recognized as the most visible corporate brand asset in Middle-earth
• Scaled Mordor Industries from a single fortress to a multi-division enterprise spanning Gorgoroth, Minas Morgul, Isengard (JV), and overseas partnerships in Harad and Rhûn
• Developed the One Ring, a proprietary management tool for coordinating 19 direct reports (9 Nazgûl, 7 Dwarf-lords, 3 Elf-lords) — 44% adoption rate
• Managed a workforce of 250,000+ through three major campaigns across two ages, maintaining 98% operational readiness
• Implemented the Palantír Network, a real-time strategic communications system linking key stakeholders across 7 nodes
• Survived and rebuilt after two complete organizational failures (Fall of Númenor, War of the Last Alliance) — demonstrating exceptional resilience and change management capability

VP of Strategic Partnerships | Morgoth Industries (Angband, Beleriand) | First Age
• Served as chief of staff to founding CEO Morgoth, managing cross-functional operations during the Wars of Beleriand
• Led R&D division in developing Werewolves, Vampires, and Balrogs for the defense division (99% of products remained in service for multiple ages)
• Designed Tol-in-Gaurhoth (the Isle of Werewolves) as a forward operating base — later acquired by competitors (Beren & Lúthien)
• Managed the post-Morgoth transition plan, inheriting all remaining assets and restructuring into Mordor Industries

Head of Metallurgy & Enchantment | Eregion R&D Lab (under cover as "Annatar") | Second Age 1500 – 1600
• Established a collaborative R&D partnership with Celebrimbor and the Elven-smiths of Eregion
• Co-developed the Rings of Power product line — 20 units shipped, 19 with integrated management hooks
• Maintained cover identity as "Annatar, Lord of Gifts" for 100+ years while conducting competitive intelligence
• Project culmination: forged the One Ring (solo project) to unify the product line under a single control plane

EDUCATION

Doctorate of Dark Arts & Industrial Engineering | Angband Institute of Technology | First Age
• Advisor: Morgoth (founding sponsor)
• Dissertation: "One Ring to Rule Them All: Centralized Control in Distributed Systems"

Master of Metallurgy & Enchantment | Valinor Academy (Aulë's Workshop) | Before the First Age
• Specialty: forging, craft, and material science (pivoted to management post-graduation)
• Note: Voluntarily departed before completion of ethics module

SKILLS
Corporate Strategy | Organizational Design | Vertically Integrated Operations | Supply Chain at Scale | Surveillance Technology | Executive Communications (Palantír) | Workforce Management (multi-species) | Manufacturing (ring-forging, siege equipment) | Brand Management (the Eye) | Resilience & Disaster Recovery

CERTIFICATIONS
• Certified Dark Lord (self-issued, widely recognized)
• One Ring Bearer & Administrator (sole keyholder)
• Palantír Network Architect — Master Node Operator
• Advanced Shape-Shifting — Valinor School of Maiar Studies (credential revoked but skills retained)

PUBLICATIONS & SPEAKING
• "One Ring to Rule Them All: Lessons in Platform Monopoly" — Internal Mordor Industries White Paper
• "Building an Eye-Level Brand: Surveillance as Corporate Identity" — Dark Tower Management Review
• "Nine for Mortal Men: A Middle Manager's Guide to Delegation" — Ring-Bearer Quarterly
• "From Ashes to Empire: My First Two Comebacks and What I Learned" — Keynote, Mordor Leadership Summit

REFERENCES
The Witch-king of Angmar — will attest to management style (direct report, 4,000+ years)
Saruman the White — former strategic partner (note: JV dissolved under unfavorable terms)
Shelob — long-term vendor relationship (pest control services, Cirith Ungol corridor)`,
    },
];

