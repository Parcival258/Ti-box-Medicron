import Equipment from '#models/equipment'
import EquipmentType from '#models/equipment_type'
import { inferEquipmentTypeCapabilities } from '#services/inventory/equipment_type_capabilities'

type EquipmentTypePayload = Partial<EquipmentType>

export default class EquipmentTypeService {
  list() {
    return EquipmentType.query().orderBy('name', 'asc')
  }

  create(payload: EquipmentTypePayload) {
    const inferred = inferEquipmentTypeCapabilities(payload.name ?? '')

    return EquipmentType.create({
      ...payload,
      hasNetworkFields: payload.hasNetworkFields ?? inferred.hasNetworkFields,
      hasHardwareFields: payload.hasHardwareFields ?? inferred.hasHardwareFields,
    })
  }

  find(id: string) {
    return EquipmentType.find(id)
  }

  async update(id: string, payload: EquipmentTypePayload) {
    const equipmentType = await this.find(id)

    if (!equipmentType) {
      return null
    }

    const previousName = equipmentType.name
    equipmentType.merge(payload)
    await equipmentType.save()

    if (payload.name && payload.name !== previousName) {
      await Equipment.query().where('type', previousName).update({ type: payload.name })
    }

    return equipmentType
  }

  async deactivate(id: string) {
    return this.update(id, { isActive: false })
  }
}
