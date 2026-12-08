import { localizeMemosDashboardLinks } from '../shared/docs-routing.mjs'

export default function remarkDashboardLinks({ dashboardUrl }) {
  function visit(node) {
    if (typeof node.url === 'string') {
      node.url = localizeMemosDashboardLinks(node.url, dashboardUrl)
    }
    if (typeof node.value === 'string') {
      node.value = localizeMemosDashboardLinks(node.value, dashboardUrl)
    }
    for (const child of node.children ?? []) {
      visit(child)
    }
  }

  return visit
}
