const web = '^apps/web/src/'
const api = '^apps/api/src/'
const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared']

function forbid(name, from, to) {
  return { name, severity: 'error', from, to }
}

const frontendRules = layers.slice(1).flatMap((layer, index) => {
  const higher = layers.slice(0, index + 1).join('|')
  return [
    forbid(layer + '-imports-down', { path: web + layer + '/' }, { path: web + '(' + higher + ')/' }),
    forbid(layer + '-public-api', { path: web + '(' + higher + ')/' }, {
      path: web + layer + '/', pathNot: web + layer + '/[^/]+/index\\.tsx?$',
    }),
  ]
})

module.exports = {
  forbidden: [
    ...frontendRules,
    forbid('independent-slices', { path: web + '(pages|widgets|features|entities)/([^/]+)/' }, {
      path: web + '$1/', pathNot: web + '$1/$2/',
    }),
    forbid('domain-is-pure', { path: api + 'domain/' }, { pathNot: api + 'domain/' }),
    forbid('application-depends-inward', { path: api + 'application/' }, {
      pathNot: api + '(application|domain)/',
    }),
    forbid('independent-adapters', { path: api + 'adapters/(in|out)/' }, {
      path: api, pathNot: api + '(adapters/$1|application|domain)/',
    }),
    forbid('web-does-not-import-api', { path: web }, { path: '^apps/api/' }),
    forbid('api-does-not-import-web', { path: api }, { path: '^apps/web/' }),
    forbid('no-cycles', {}, { circular: true }),
    forbid('all-imports-resolve', {}, { couldNotResolve: true }),
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
      mainFields: ['module', 'main'],
    },
  },
}
