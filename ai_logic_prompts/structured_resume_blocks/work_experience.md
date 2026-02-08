### {{roleName}}

**{{memberOf.name}}**{{#memberOf.location}} · {{memberOf.location.address.addressLocality}}{{#memberOf.location.address.addressRegion}}, {{memberOf.location.address.addressRegion}}{{/memberOf.location.address.addressRegion}}{{/memberOf.location}}
{{startDate}} – {{#endDate}}{{endDate}}{{/endDate}}{{^endDate}}Present{{/endDate}}{{#employmentType}} · {{employmentType}}{{/employmentType}}{{#workLocationType}} · {{workLocationType}}{{/workLocationType}}

{{#description}}
{{description}}

{{/description}}
{{#responsibilities}}
**Responsibilities**
{{#each responsibilities}}
- {{this}}
{{/each}}

{{/responsibilities}}
{{#achievements}}
**Achievements**
{{#each achievements}}
- {{this}}
{{/each}}

{{/achievements}}
{{#keywords}}
**Technologies**: {{#each keywords}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
{{/keywords}}
