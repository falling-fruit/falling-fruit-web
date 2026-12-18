import { DisplayComponents, LocalizedType, TypesAccess } from './localizedTypes'

interface RenderTreeNode {
  id: number
  parent: RenderTreeNode | null
  value?: number
  display: DisplayComponents
  count: number
  children: RenderTreeNode[]
  isSelected: boolean
  isIndeterminate: boolean
  isDisabled: boolean
}

class SelectTreeBuilder {
  private typesAccess: TypesAccess
  private countsById: { [key: number]: number }
  private showOnlyOnMap: boolean
  private searchValue: string
  private selectedTypes: number[]
  private visibleSelectableTypeIds: Set<number>

  constructor(
    typesAccess: TypesAccess,
    countsById: { [key: number]: number },
    showOnlyOnMap: boolean,
    searchValue: string,
    selectedTypes: number[],
  ) {
    this.typesAccess = typesAccess
    this.countsById = countsById
    this.showOnlyOnMap = showOnlyOnMap
    this.searchValue = searchValue.toLowerCase()
    this.selectedTypes = selectedTypes
    this.visibleSelectableTypeIds = new Set()
  }

  buildRenderTree(): RenderTreeNode[] {
    const rootNodes = this.typesAccess.localizedTypes.filter(
      (type) => type.parentId === 0,
    )
    return rootNodes
      .map((node) => this.buildNode(node, null, false))
      .filter((node): node is RenderTreeNode => node !== null)
  }

  private buildNode(
    type: LocalizedType,
    parent: RenderTreeNode | null = null,
    parentMatchesSearch: boolean = false,
  ): RenderTreeNode | null {
    const count = this.getAggregatedCount(type.id)
    if (this.showOnlyOnMap && count === 0) {
      return null
    }
    const searchLabel = `${type.commonName} ${type.scientificName}`.trim()
    const matchesSearch =
      !this.searchValue || searchLabel.toLowerCase().includes(this.searchValue)

    const node: RenderTreeNode = {
      id: type.id,
      parent,
      display: type.displayComponents(),
      count,
      children: [],
      isSelected: this.selectedTypes.includes(type.id),
      isIndeterminate: false,
      isDisabled:
        this.searchValue !== '' && !matchesSearch && !parentMatchesSearch,
    }

    const children = (this.typesAccess.childrenById[type.id] || [])
      .map((childId) =>
        this.buildNode(this.typesAccess.getType(childId), node, matchesSearch),
      )
      .filter((child): child is RenderTreeNode => child !== null)

    if (!matchesSearch && !parentMatchesSearch && children.length === 0) {
      return null
    }

    if (!node.isDisabled && type.isSelectable) {
      this.visibleSelectableTypeIds.add(type.id)
    }

    node.children = children

    const ownCount = this.getCount(type.id)
    if (
      children.length &&
      (ownCount > 0 || (!this.showOnlyOnMap && type.isSelectable)) &&
      matchesSearch
    ) {
      const childNode: RenderTreeNode = {
        ...node,
        id: -type.id, // Use negative ID to ensure uniqueness
        parent: node,
        count: ownCount,
        value: type.id,
        children: [],
        isSelected: this.selectedTypes.includes(type.id),
        isIndeterminate: false,
        isDisabled: !matchesSearch,
      }
      node.children.unshift(childNode)
    } else if (children.length === 0) {
      node.value = type.id
    }

    // Calculate isSelected and isIndeterminate
    if (node.children.length > 0) {
      const allChildrenSelected = node.children.every(
        (child) => child.isSelected,
      )
      const someChildrenSelected = node.children.some(
        (child) => child.isSelected || child.isIndeterminate,
      )
      node.isSelected = allChildrenSelected
      node.isIndeterminate = !allChildrenSelected && someChildrenSelected
    }
    return node
  }

  private getCount(id: number): number {
    return this.countsById[id] || 0
  }

  private getAggregatedCount(id: number): number {
    let count = this.getCount(id)
    const children = this.typesAccess.childrenById[id] || []
    for (const childId of children) {
      count += this.getAggregatedCount(childId)
    }
    return count
  }

  getVisibleSelectableTypeIds(): number[] {
    return Array.from(this.visibleSelectableTypeIds)
  }
}

interface SelectTreeResult {
  tree: RenderTreeNode[]
  visibleSelectableTypeIds: number[]
}

function buildSelectTree(
  typesAccess: TypesAccess,
  countsById: { [key: number]: number },
  showOnlyOnMap: boolean,
  searchValue: string,
  selectedTypes: number[],
): SelectTreeResult {
  const builder = new SelectTreeBuilder(
    typesAccess,
    countsById,
    showOnlyOnMap,
    searchValue,
    selectedTypes,
  )
  const tree = builder.buildRenderTree()
  const visibleSelectableTypeIds = builder.getVisibleSelectableTypeIds()
  return { tree, visibleSelectableTypeIds }
}

export default buildSelectTree
