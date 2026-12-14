import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'maintenance_records'

  async up() {
    await this.db.rawQuery(`
      alter table maintenance_records
        add column if not exists checklist jsonb null,
        add column if not exists received_signature_image text null
    `)
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('checklist')
      table.dropColumn('received_signature_image')
    })
  }
}
