### {{name}}

{{#role}}**Role**: {{role}} · {{/role}}{{#projectType}}{{projectType}}{{/projectType}}
{{#startDate}}{{startDate}}{{/startDate}}{{#endDate}} – {{endDate}}{{/endDate}}{{^endDate}}{{#startDate}} – Present{{/startDate}}{{/endDate}}

{{#description}}
{{description}}

{{/description}}
{{#url}}🔗 [{{url}}]({{url}}){{/url}}

{{#bulletMeta}}
{{#each bulletMeta}}
- {{this.text}}
{{/each}}

{{/bulletMeta}}
{{#keywords}}
**Technologies**: {{#each keywords}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
{{/keywords}}
