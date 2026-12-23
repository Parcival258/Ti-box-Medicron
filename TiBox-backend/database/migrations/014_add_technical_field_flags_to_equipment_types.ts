import { inferEquipmentTypeCapabilities } from '#services/inventory/equipment_type_capabilities'
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'equipment_types'

  async up() {
    await this.db.rawQuery(`
      alter table equipment_types
        add column if not exists has_network_fields boolean not null default false,
        add column if not exists has_hardware_fields boolean not null default false
    `)

    this.defer(async (db) => {
      const rows = (await db.from(this.tableName).select('id', 'name')) as Array<{
        id: string
        name: string
      }>

      for (const row of rows) {
        const capabilities = inferEquipmentTypeCapabilities(row.name)
        await db.from(this.tableName).where('id', row.id).update({
          has_network_fields: capabilities.hasNetworkFields,
          has_hardware_fields: capabilities.hasHardwareFields,
        })
      }
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('has_hardware_fields')
      table.dropColumn('has_network_fields')
    })
  }
}
