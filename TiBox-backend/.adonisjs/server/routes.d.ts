import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.session.login': { paramsTuple?: []; params?: {} }
    'auth.session.logout': { paramsTuple?: []; params?: {} }
    'session.me': { paramsTuple?: []; params?: {} }
    'profile.show': { paramsTuple?: []; params?: {} }
    'alerts.catalogs': { paramsTuple?: []; params?: {} }
    'alerts.index': { paramsTuple?: []; params?: {} }
    'alerts.run': { paramsTuple?: []; params?: {} }
    'alerts.acknowledge': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.assign': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.self_assign': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.note': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.resolve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.dismiss': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'audit_logs.index': { paramsTuple?: []; params?: {} }
    'chat.chat.users': { paramsTuple?: []; params?: {} }
    'chat.chat.conversations': { paramsTuple?: []; params?: {} }
    'chat.chat.create_direct': { paramsTuple?: []; params?: {} }
    'chat.chat.create_group': { paramsTuple?: []; params?: {} }
    'chat.chat.messages': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.create_message': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.clear_messages': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.delete_conversation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'realtime.token': { paramsTuple?: []; params?: {} }
    'settings.headquarters.index': { paramsTuple?: []; params?: {} }
    'settings.headquarters.store': { paramsTuple?: []; params?: {} }
    'settings.headquarters.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.headquarters.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.headquarters.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.headquarters.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.index': { paramsTuple?: []; params?: {} }
    'settings.locations.store': { paramsTuple?: []; params?: {} }
    'settings.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'system_logs.errors': { paramsTuple?: []; params?: {} }
    'system_logs.clear_errors': { paramsTuple?: []; params?: {} }
    'system_logs.settings': { paramsTuple?: []; params?: {} }
    'system_logs.update_settings': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.roles': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.reactivate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment.life_sheet': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.equipment.attach': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.equipment.detach': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'equipment_id': ParamValue} }
    'inventory.equipment.assignments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.assignments.store': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.assignments.return_current': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.store': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'equipment_id': ParamValue,'id': ParamValue} }
    'inventory.equipment.attachments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'equipment_id': ParamValue,'id': ParamValue} }
    'inventory.equipment_loans.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.requestable_equipment': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.requests.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_loans.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_loans.return': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.equipment_options': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.summary': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.bulk': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.store': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.pending': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.reschedule': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.metrics': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.store': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.close': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.reception': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.execution': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.closure': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.attachments.index': { paramsTuple: [ParamValue]; params: {'record_id': ParamValue} }
    'inventory.maintenance.records.attachments.store': { paramsTuple: [ParamValue]; params: {'record_id': ParamValue} }
    'inventory.maintenance.records.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'record_id': ParamValue,'id': ParamValue} }
    'inventory.maintenance.records.attachments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'record_id': ParamValue,'id': ParamValue} }
    'inventory.failure_reports.index': { paramsTuple?: []; params?: {} }
    'inventory.failure_reports.store': { paramsTuple?: []; params?: {} }
    'inventory.failure_reports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.close': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.maintenance.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.categories.index': { paramsTuple?: []; params?: {} }
    'support.categories.store': { paramsTuple?: []; params?: {} }
    'support.categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.subtypes.store': { paramsTuple?: []; params?: {} }
    'support.subtypes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.dashboard': { paramsTuple?: []; params?: {} }
    'support.reports.index': { paramsTuple?: []; params?: {} }
    'support.reports.export': { paramsTuple?: []; params?: {} }
    'support.reports.executive_summary': { paramsTuple?: []; params?: {} }
    'support.tickets.index': { paramsTuple?: []; params?: {} }
    'support.tickets.store': { paramsTuple?: []; params?: {} }
    'support.tickets.from_voice': { paramsTuple?: []; params?: {} }
    'support.tickets.from_text': { paramsTuple?: []; params?: {} }
    'support.tickets.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.resolve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.escalate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.audio': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.integrations.status': { paramsTuple?: []; params?: {} }
    'support.integrations.config.show': { paramsTuple?: []; params?: {} }
    'support.integrations.config.update': { paramsTuple?: []; params?: {} }
    'support.integrations.test': { paramsTuple?: []; params?: {} }
    'support.telegram.link.show': { paramsTuple?: []; params?: {} }
    'support.telegram.link.code': { paramsTuple?: []; params?: {} }
    'support.telegram.link.destroy': { paramsTuple?: []; params?: {} }
    'internal.support.catalog_context': { paramsTuple?: []; params?: {} }
    'internal.support.telegram.verify_link': { paramsTuple?: []; params?: {} }
    'internal.support.telegram.user': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.tickets.from_telegram': { paramsTuple?: []; params?: {} }
    'internal.support.tickets.telegram_action': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'internal.support.telegram.pending': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.telegram.summary': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
  }
  GET: {
    'session.me': { paramsTuple?: []; params?: {} }
    'profile.show': { paramsTuple?: []; params?: {} }
    'alerts.catalogs': { paramsTuple?: []; params?: {} }
    'alerts.index': { paramsTuple?: []; params?: {} }
    'audit_logs.index': { paramsTuple?: []; params?: {} }
    'chat.chat.users': { paramsTuple?: []; params?: {} }
    'chat.chat.conversations': { paramsTuple?: []; params?: {} }
    'chat.chat.messages': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'settings.headquarters.index': { paramsTuple?: []; params?: {} }
    'settings.headquarters.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.index': { paramsTuple?: []; params?: {} }
    'settings.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'system_logs.errors': { paramsTuple?: []; params?: {} }
    'system_logs.settings': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.roles': { paramsTuple?: []; params?: {} }
    'inventory.equipment.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment.life_sheet': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.assignments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'equipment_id': ParamValue,'id': ParamValue} }
    'inventory.equipment_loans.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.requestable_equipment': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.equipment_options': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.summary': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.metrics': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.attachments.index': { paramsTuple: [ParamValue]; params: {'record_id': ParamValue} }
    'inventory.maintenance.records.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'record_id': ParamValue,'id': ParamValue} }
    'inventory.failure_reports.index': { paramsTuple?: []; params?: {} }
    'inventory.failure_reports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.categories.index': { paramsTuple?: []; params?: {} }
    'support.dashboard': { paramsTuple?: []; params?: {} }
    'support.reports.index': { paramsTuple?: []; params?: {} }
    'support.reports.export': { paramsTuple?: []; params?: {} }
    'support.tickets.index': { paramsTuple?: []; params?: {} }
    'support.tickets.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.audio': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.integrations.status': { paramsTuple?: []; params?: {} }
    'support.integrations.config.show': { paramsTuple?: []; params?: {} }
    'support.telegram.link.show': { paramsTuple?: []; params?: {} }
    'internal.support.catalog_context': { paramsTuple?: []; params?: {} }
    'internal.support.telegram.user': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.telegram.pending': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.telegram.summary': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
  }
  HEAD: {
    'session.me': { paramsTuple?: []; params?: {} }
    'profile.show': { paramsTuple?: []; params?: {} }
    'alerts.catalogs': { paramsTuple?: []; params?: {} }
    'alerts.index': { paramsTuple?: []; params?: {} }
    'audit_logs.index': { paramsTuple?: []; params?: {} }
    'chat.chat.users': { paramsTuple?: []; params?: {} }
    'chat.chat.conversations': { paramsTuple?: []; params?: {} }
    'chat.chat.messages': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.index': { paramsTuple?: []; params?: {} }
    'settings.headquarters.index': { paramsTuple?: []; params?: {} }
    'settings.headquarters.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.index': { paramsTuple?: []; params?: {} }
    'settings.locations.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'system_logs.errors': { paramsTuple?: []; params?: {} }
    'system_logs.settings': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.roles': { paramsTuple?: []; params?: {} }
    'inventory.equipment.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment.life_sheet': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.assignments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.index': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'equipment_id': ParamValue,'id': ParamValue} }
    'inventory.equipment_loans.index': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.requestable_equipment': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.catalogs': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.equipment_options': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.summary': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.metrics': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.index': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.attachments.index': { paramsTuple: [ParamValue]; params: {'record_id': ParamValue} }
    'inventory.maintenance.records.attachments.show': { paramsTuple: [ParamValue,ParamValue]; params: {'record_id': ParamValue,'id': ParamValue} }
    'inventory.failure_reports.index': { paramsTuple?: []; params?: {} }
    'inventory.failure_reports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.categories.index': { paramsTuple?: []; params?: {} }
    'support.dashboard': { paramsTuple?: []; params?: {} }
    'support.reports.index': { paramsTuple?: []; params?: {} }
    'support.reports.export': { paramsTuple?: []; params?: {} }
    'support.tickets.index': { paramsTuple?: []; params?: {} }
    'support.tickets.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.audio': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.integrations.status': { paramsTuple?: []; params?: {} }
    'support.integrations.config.show': { paramsTuple?: []; params?: {} }
    'support.telegram.link.show': { paramsTuple?: []; params?: {} }
    'internal.support.catalog_context': { paramsTuple?: []; params?: {} }
    'internal.support.telegram.user': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.telegram.pending': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
    'internal.support.telegram.summary': { paramsTuple: [ParamValue]; params: {'chatId': ParamValue} }
  }
  POST: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.session.login': { paramsTuple?: []; params?: {} }
    'auth.session.logout': { paramsTuple?: []; params?: {} }
    'alerts.run': { paramsTuple?: []; params?: {} }
    'chat.chat.create_direct': { paramsTuple?: []; params?: {} }
    'chat.chat.create_group': { paramsTuple?: []; params?: {} }
    'chat.chat.create_message': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'realtime.token': { paramsTuple?: []; params?: {} }
    'settings.headquarters.store': { paramsTuple?: []; params?: {} }
    'settings.locations.store': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_types.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_groups.equipment.attach': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.assignments.store': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment.attachments.store': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment_loans.requests.store': { paramsTuple?: []; params?: {} }
    'inventory.equipment_loans.store': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.bulk': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.schedules.store': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.store': { paramsTuple?: []; params?: {} }
    'inventory.maintenance.records.attachments.store': { paramsTuple: [ParamValue]; params: {'record_id': ParamValue} }
    'inventory.failure_reports.store': { paramsTuple?: []; params?: {} }
    'inventory.failure_reports.maintenance.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.categories.store': { paramsTuple?: []; params?: {} }
    'support.subtypes.store': { paramsTuple?: []; params?: {} }
    'support.reports.executive_summary': { paramsTuple?: []; params?: {} }
    'support.tickets.store': { paramsTuple?: []; params?: {} }
    'support.tickets.from_voice': { paramsTuple?: []; params?: {} }
    'support.tickets.from_text': { paramsTuple?: []; params?: {} }
    'support.tickets.escalate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.integrations.test': { paramsTuple?: []; params?: {} }
    'support.telegram.link.code': { paramsTuple?: []; params?: {} }
    'internal.support.telegram.verify_link': { paramsTuple?: []; params?: {} }
    'internal.support.tickets.from_telegram': { paramsTuple?: []; params?: {} }
    'internal.support.tickets.telegram_action': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'alerts.acknowledge': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.assign': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.self_assign': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.note': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.resolve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'alerts.dismiss': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.headquarters.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'system_logs.update_settings': { paramsTuple?: []; params?: {} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.reactivate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_types.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.assignments.return_current': { paramsTuple: [ParamValue]; params: {'equipment_id': ParamValue} }
    'inventory.equipment_loans.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_loans.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_loans.return': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.pending': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.reschedule': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.close': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.reception': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.execution': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.closure': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.patch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.close': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.subtypes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.tickets.resolve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'chat.chat.clear_messages': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'chat.chat.delete_conversation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.headquarters.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'system_logs.clear_errors': { paramsTuple?: []; params?: {} }
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_types.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment_groups.equipment.detach': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'equipment_id': ParamValue} }
    'inventory.equipment.attachments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'equipment_id': ParamValue,'id': ParamValue} }
    'inventory.maintenance.records.attachments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'record_id': ParamValue,'id': ParamValue} }
    'support.tickets.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.telegram.link.destroy': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'settings.headquarters.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.locations.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.equipment.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.schedules.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.maintenance.records.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.failure_reports.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.integrations.config.update': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}