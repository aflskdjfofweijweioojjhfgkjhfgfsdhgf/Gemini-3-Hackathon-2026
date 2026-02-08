# {{about.name}}

{{#about.honorificPrefix}}{{about.honorificPrefix}} {{/about.honorificPrefix}}{{about.givenName}}{{#about.additionalName}} {{about.additionalName}}{{/about.additionalName}} {{about.familyName}}{{#about.honorificSuffix}}, {{about.honorificSuffix}}{{/about.honorificSuffix}}

{{#about.jobTitle}}**{{about.jobTitle}}**{{/about.jobTitle}}

{{#about.description}}
{{about.description}}
{{/about.description}}

---

{{#address}}
📍 {{#address.streetAddress}}{{address.streetAddress}}, {{/address.streetAddress}}{{address.addressLocality}}{{#address.addressRegion}}, {{address.addressRegion}}{{/address.addressRegion}}{{#address.postalCode}} {{address.postalCode}}{{/address.postalCode}}{{#address.addressCountry}}, {{address.addressCountry}}{{/address.addressCountry}}
{{/address}}

{{#contactPoints}}
**Contact**
{{#each contactPoints}}
{{> contact_point}}
{{/each}}
{{/contactPoints}}

{{#socialProfiles}}
**Profiles**
{{#each socialProfiles}}
{{> social_profile}}
{{/each}}
{{/socialProfiles}}

---

{{#workExperience}}
## Experience

{{#each workExperience}}
{{> work_experience}}

{{/each}}
{{/workExperience}}

---

{{#education}}
## Education

{{#each education}}
{{> education}}

{{/each}}
{{/education}}

---

{{#skills}}
## Skills

{{#each skills}}
{{> skill}}
{{/each}}
{{/skills}}

---

{{#certifications}}
## Certifications

{{#each certifications}}
{{> certification}}
{{/each}}
{{/certifications}}

---

{{#projects}}
## Projects

{{#each projects}}
{{> project}}

{{/each}}
{{/projects}}

---

{{#volunteering}}
## Volunteering

{{#each volunteering}}
{{> volunteering}}

{{/each}}
{{/volunteering}}

---

{{#awards}}
## Awards

{{#each awards}}
{{> award}}
{{/each}}
{{/awards}}

---

{{#languages}}
## Languages

{{#each languages}}
{{> language_proficiency}}
{{/each}}
{{/languages}}

---

{{#publications}}
## Publications

{{#each publications}}
{{> publication}}
{{/each}}
{{/publications}}

---

{{#points}}
## Line Traceability

| Line | Category | Content | Confidence | Block |
|------|----------|---------|------------|-------|
{{#each points}}
{{> resume_point}}
{{/each}}
{{/points}}
