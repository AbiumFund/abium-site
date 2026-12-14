/** Тёмная тема Swagger UI в палитре сайта Abium. */
export const swaggerUiDarkCss = `
html, body { background: #0b1220; }
.swagger-ui, .swagger-ui .info .title, .swagger-ui .opblock-tag, .swagger-ui .opblock .opblock-summary-description,
.swagger-ui .parameter__name, .swagger-ui .parameter__type, .swagger-ui table thead tr th, .swagger-ui table thead tr td,
.swagger-ui .response-col_status, .swagger-ui .tab li, .swagger-ui .model-title, .swagger-ui .model, .swagger-ui label,
.swagger-ui .info li, .swagger-ui .info p, .swagger-ui .info table, .swagger-ui .opblock-description-wrapper p,
.swagger-ui .opblock-external-docs-wrapper p, .swagger-ui .opblock-title_normal p, .swagger-ui .markdown p,
.swagger-ui .renderedMarkdown p, .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5,
.swagger-ui .opblock .opblock-section-header h4, .swagger-ui .scheme-container .schemes > label,
.swagger-ui .servers-title, .swagger-ui .prop-type, .swagger-ui .model-toggle:after { color: #e8ecf4 !important; }
.swagger-ui .topbar { display: none; }
.swagger-ui .scheme-container, .swagger-ui .opblock .opblock-section-header { background: #0f1a2e; box-shadow: none; }
.swagger-ui .opblock { background: #131f36; border-color: rgba(255,255,255,.1); box-shadow: none; }
.swagger-ui .opblock .opblock-summary { border-color: rgba(255,255,255,.08); }
.swagger-ui .opblock-tag { border-color: rgba(255,255,255,.1); }
.swagger-ui section.models { border-color: rgba(255,255,255,.1); }
.swagger-ui section.models .model-container { background: #131f36; }
.swagger-ui input, .swagger-ui select, .swagger-ui textarea { background: #0f1a2e; color: #e8ecf4; border-color: rgba(255,255,255,.15); }
.swagger-ui .btn { color: #e8ecf4; border-color: rgba(255,255,255,.25); }
.swagger-ui .btn.execute { background: #5b8cff; border-color: #5b8cff; color: #0b1220; }
.swagger-ui a, .swagger-ui .info a { color: #8fb0ff; }
.swagger-ui .opblock-body pre.microlight, .swagger-ui .highlight-code > .microlight { background: #0b1220 !important; }
.swagger-ui svg:not(:root) { fill: #a8b3c7; }
`;
