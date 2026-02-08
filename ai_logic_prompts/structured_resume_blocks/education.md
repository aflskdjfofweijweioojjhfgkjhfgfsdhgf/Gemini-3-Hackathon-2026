### {{name}}

**{{recognizedBy.name}}**{{#recognizedBy.location}} · {{recognizedBy.location.address.addressLocality}}{{#recognizedBy.location.address.addressRegion}}, {{recognizedBy.location.address.addressRegion}}{{/recognizedBy.location.address.addressRegion}}{{/recognizedBy.location}}
{{#startDate}}{{startDate}} – {{/startDate}}{{#dateCreated}}{{dateCreated}}{{/dateCreated}}{{#expectedGraduation}} (Expected: {{expectedGraduation}}){{/expectedGraduation}}
{{#about}}Field of Study: {{about}}{{/about}}{{#minor}} · Minor: {{minor}}{{/minor}}{{#specialization}} · Specialization: {{specialization}}{{/specialization}}

{{#gpa}}**GPA**: {{gpa}}{{/gpa}}{{#honors}} · {{honors}}{{/honors}}

{{#thesis}}
**Thesis**: {{thesis}}

{{/thesis}}
{{#relevantCoursework}}
**Relevant Coursework**: {{#each relevantCoursework}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}

{{/relevantCoursework}}
{{#activities}}
**Activities**: {{#each activities}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
{{/activities}}
