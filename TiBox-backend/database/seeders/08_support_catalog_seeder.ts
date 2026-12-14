import SupportCategory from '#models/support_category'
import SupportSubtype, { type SupportTicketPriority } from '#models/support_subtype'
import { BaseSeeder } from '@adonisjs/lucid/seeders'

type SeedCategory = {
  color: string
  description: string
  name: string
  slug: string
  sortOrder: number
  subtypes: Array<{
    defaultPriority?: SupportTicketPriority
    description: string
    name: string
    slug: string
    sortOrder: number
  }>
}

const SUPPORT_CATALOG: SeedCategory[] = [
  {
    name: 'Impresoras',
    slug: 'impresoras',
    color: 'cyan',
    description: 'Incidencias con impresoras térmicas, láser, multifuncionales y etiquetas.',
    sortOrder: 1,
    subtypes: [
      {
        name: 'Atasco de papel',
        slug: 'atasco-de-papel',
        description: 'Retiro de papel atascado, limpieza de rodillos o ajuste de bandeja.',
        defaultPriority: 'medium',
        sortOrder: 1,
      },
      {
        name: 'Cambio de tóner o tinta',
        slug: 'cambio-toner-tinta',
        description: 'Suministro o reemplazo de tóner, cartucho o cinta térmica.',
        defaultPriority: 'low',
        sortOrder: 2,
      },
      {
        name: 'Driver o sin conexión',
        slug: 'driver-sin-conexion',
        description: 'Reinstalación de controlador, cola de impresión o IP de impresora.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
      {
        name: 'Falla mecánica o mantenimiento',
        slug: 'falla-mecanica',
        description: 'Daño físico, fusor, cabezal térmico o revisión preventiva.',
        defaultPriority: 'high',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Accesos y contraseñas',
    slug: 'accesos-y-contrasenas',
    color: 'amber',
    description: 'Restablecimiento de claves, desbloqueo de usuarios y permisos de acceso.',
    sortOrder: 2,
    subtypes: [
      {
        name: 'Olvido de contraseña de equipo',
        slug: 'olvido-contrasena-equipo',
        description: 'Restablecimiento o recuperación de contraseña de inicio de sesión.',
        defaultPriority: 'medium',
        sortOrder: 1,
      },
      {
        name: 'Desbloqueo de usuario',
        slug: 'desbloqueo-usuario',
        description: 'Desbloqueo de cuenta en dominio, aplicativo o correo.',
        defaultPriority: 'high',
        sortOrder: 2,
      },
      {
        name: 'Creación o baja de cuenta',
        slug: 'creacion-baja-cuenta',
        description: 'Alta de nuevo colaborador o retiro de accesos.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
      {
        name: 'Permisos de red o carpeta',
        slug: 'permisos-red-carpeta',
        description: 'Acceso a carpetas compartidas, impresoras en red o módulos.',
        defaultPriority: 'low',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Software y aplicativos',
    slug: 'software-y-aplicativos',
    color: 'violet',
    description: 'Soporte a historia clínica, aplicativos asistenciales/administrativos y sistema operativo.',
    sortOrder: 3,
    subtypes: [
      {
        name: 'Error en historia clínica o aplicativo',
        slug: 'error-historia-clinica-aplicativo',
        description: 'Fallos funcionales, validación o sesión en sistema misional.',
        defaultPriority: 'high',
        sortOrder: 1,
      },
      {
        name: 'Instalación o actualización',
        slug: 'instalacion-actualizacion',
        description: 'Despliegue o actualización de software autorizado.',
        defaultPriority: 'low',
        sortOrder: 2,
      },
      {
        name: 'Lentitud o cierre inesperado',
        slug: 'lentitud-cierre-inesperado',
        description: 'Bloqueo de aplicación, limpieza de caché o consumo alto de recursos.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
      {
        name: 'Configuración de perfil o navegador',
        slug: 'configuracion-perfil',
        description: 'Ajustes de entorno, certificados o accesos directos.',
        defaultPriority: 'low',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Red e internet',
    slug: 'red-e-internet',
    color: 'emerald',
    description: 'Conectividad cableada, Wi-Fi, VPN y enlaces entre sedes.',
    sortOrder: 4,
    subtypes: [
      {
        name: 'Sin conexión a internet o red',
        slug: 'sin-conexion',
        description: 'Caída de enlace, DHCP/DNS o pérdida de red en puesto/área.',
        defaultPriority: 'critical',
        sortOrder: 1,
      },
      {
        name: 'Wi-Fi inestable',
        slug: 'wifi-inestable',
        description: 'Desconexiones frecuentes o baja señal inalámbrica.',
        defaultPriority: 'medium',
        sortOrder: 2,
      },
      {
        name: 'Cableado o punto de red',
        slug: 'cableado-punto-red',
        description: 'Patch cord dañado, jack suelto o puerto de switch.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
      {
        name: 'VPN o acceso remoto',
        slug: 'vpn-acceso-remoto',
        description: 'Configuración o fallo de túnel VPN / escritorio remoto.',
        defaultPriority: 'medium',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Hardware y equipos',
    slug: 'hardware-y-equipos',
    color: 'rose',
    description: 'Diagnóstico físico de computadores, portátiles, monitores y periféricos.',
    sortOrder: 5,
    subtypes: [
      {
        name: 'Equipo no enciende',
        slug: 'equipo-no-enciende',
        description: 'Fuente de poder, placa, botón de encendido o energía eléctrica.',
        defaultPriority: 'high',
        sortOrder: 1,
      },
      {
        name: 'Pantalla o periféricos',
        slug: 'pantalla-perifericos',
        description: 'Monitor, teclado, mouse, lector de código de barras o cámara.',
        defaultPriority: 'medium',
        sortOrder: 2,
      },
      {
        name: 'Batería o cargador',
        slug: 'bateria-cargador',
        description: 'Falla de alimentación en portátiles o UPS.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
      {
        name: 'Reemplazo o mejora de componente',
        slug: 'reemplazo-componente',
        description: 'Cambio de disco SSD, memoria RAM o pieza defectuosa.',
        defaultPriority: 'medium',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Correo y ofimática',
    slug: 'correo-y-ofimatica',
    color: 'sky',
    description: 'Cuentas de correo corporativo, suite ofimática, PDF y respaldos.',
    sortOrder: 6,
    subtypes: [
      {
        name: 'Configuración de correo',
        slug: 'configuracion-correo',
        description: 'Alta en Outlook, cliente web o dispositivo móvil.',
        defaultPriority: 'low',
        sortOrder: 1,
      },
      {
        name: 'Falla en Outlook o Webmail',
        slug: 'outlook-webmail',
        description: 'Errores de envío/recepción, buzón lleno o sincronización.',
        defaultPriority: 'medium',
        sortOrder: 2,
      },
      {
        name: 'Office, Excel o PDF',
        slug: 'office-pdf',
        description: 'Activación, formato de archivos o herramientas PDF.',
        defaultPriority: 'low',
        sortOrder: 3,
      },
      {
        name: 'Respaldo de información o firma',
        slug: 'respaldo-firma',
        description: 'Copia de seguridad PST/documentos o configuración de firma.',
        defaultPriority: 'low',
        sortOrder: 4,
      },
    ],
  },
  {
    name: 'Telefonía y comunicación',
    slug: 'telefonia-y-comunicacion',
    color: 'teal',
    description: 'Teléfonos IP, extensiones, diademas y salas de videoconferencia.',
    sortOrder: 7,
    subtypes: [
      {
        name: 'Extensión sin tono o registro',
        slug: 'extension-sin-tono',
        description: 'Teléfono IP desconectado o sin línea.',
        defaultPriority: 'high',
        sortOrder: 1,
      },
      {
        name: 'Diadema o audio',
        slug: 'diadema-audio',
        description: 'Micrófono, parlantes o auriculares en puesto de atención.',
        defaultPriority: 'low',
        sortOrder: 2,
      },
      {
        name: 'Videoconferencia',
        slug: 'videoconferencia',
        description: 'Soporte para reuniones en Meet, Teams o Zoom.',
        defaultPriority: 'medium',
        sortOrder: 3,
      },
    ],
  },
  {
    name: 'Soporte general',
    slug: 'soporte-general',
    color: 'slate',
    description: 'Traslados de puesto, inducciones y requerimientos generales de TI.',
    sortOrder: 8,
    subtypes: [
      {
        name: 'Capacitación o inducción',
        slug: 'capacitacion-induccion',
        description: 'Orientación rápida al usuario sobre uso de herramientas TI.',
        defaultPriority: 'low',
        sortOrder: 1,
      },
      {
        name: 'Traslado o adecuación de puesto',
        slug: 'traslado-puesto',
        description: 'Reubicación física y conexión de equipos en nuevo consultorio/oficina.',
        defaultPriority: 'medium',
        sortOrder: 2,
      },
      {
        name: 'Solicitud puntual',
        slug: 'solicitud-puntual',
        description: 'Requerimiento operativo no cubierto en otra categoría.',
        defaultPriority: 'low',
        sortOrder: 3,
      },
    ],
  },
]

export default class extends BaseSeeder {
  async run() {
    for (const item of SUPPORT_CATALOG) {
      const category = await SupportCategory.updateOrCreate(
        { slug: item.slug },
        {
          name: item.name,
          slug: item.slug,
          description: item.description,
          color: item.color,
          isActive: true,
          sortOrder: item.sortOrder,
        }
      )

      for (const subtype of item.subtypes) {
        await SupportSubtype.updateOrCreate(
          {
            categoryId: category.id,
            slug: subtype.slug,
          },
          {
            categoryId: category.id,
            name: subtype.name,
            slug: subtype.slug,
            description: subtype.description,
            defaultPriority: subtype.defaultPriority ?? 'medium',
            isActive: true,
            sortOrder: subtype.sortOrder,
          }
        )
      }
    }
  }
}
