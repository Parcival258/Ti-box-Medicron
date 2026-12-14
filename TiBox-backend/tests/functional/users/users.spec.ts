import Permission from '#models/permission'
import Role from '#models/role'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

async function createActorWithPermissions(permissionSlugs: string[]) {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const role = await Role.create({
    name: `Role ${suffix}`,
    slug: `role-${suffix}`,
    isActive: true,
  })

  const permissions = await Promise.all(
    permissionSlugs.map((slug) =>
      Permission.updateOrCreate(
        { slug },
        {
          name: slug,
          slug,
          description: null,
        }
      )
    )
  )

  await role.related('permissions').sync(permissions.map((permission) => permission.id))

  const user = await User.create({
    name: `Actor ${suffix}`,
    email: `actor-${suffix}@example.com`,
    password: 'Password1',
    roleId: role.id,
    isActive: true,
  })

  return { role, user }
}

test.group('Users management', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('creates a user with a valid payload and role', async ({ assert, client }) => {
    const { user: admin } = await createActorWithPermissions([
      'users.view',
      'users.create',
      'users.update',
    ])
    const targetRole = await Role.create({
      name: 'Rol Prueba',
      slug: `rol-prueba-${Date.now()}`,
      isActive: true,
    })

    const response = await client.post('/api/v1/users').loginAs(admin).json({
      name: 'Nuevo Usuario',
      email: 'nuevo.usuario@example.com',
      password: 'Password1',
      roleId: targetRole.id,
      isActive: true,
    })

    response.assertCreated()
    const body = response.body() as {
      data: {
        user: {
          email: string
          name: string
          role: { id: string } | null
        }
      }
    }

    assert.equal(body.data.user.name, 'Nuevo Usuario')
    assert.equal(body.data.user.email, 'nuevo.usuario@example.com')
    assert.equal(body.data.user.role?.id, targetRole.id)
  })

  test('creates a user without roleId', async ({ assert, client }) => {
    const { user: admin } = await createActorWithPermissions(['users.create'])

    const response = await client.post('/api/v1/users').loginAs(admin).json({
      name: 'Sin Rol',
      email: 'sin.rol@example.com',
      password: 'Password1',
      isActive: true,
    })

    response.assertCreated()
    const body = response.body() as {
      data: {
        user: {
          role: unknown
        }
      }
    }

    assert.isNull(body.data.user.role)
  })

  test('rejects weak passwords with Spanish validation messages', async ({ assert, client }) => {
    const { user: admin } = await createActorWithPermissions(['users.create'])

    const response = await client.post('/api/v1/users').loginAs(admin).json({
      name: 'Usuario Clave Debil',
      email: 'debil@example.com',
      password: '12345678',
      isActive: true,
    })

    response.assertStatus(422)
    const body = response.body() as unknown as {
      errors: Array<{ field: string; message: string }>
    }

    assert.isArray(body.errors)
    assert.equal(body.errors[0]?.field, 'password')
    assert.equal(
      body.errors[0]?.message,
      'La contraseña debe incluir al menos una letra y un número.'
    )
  })

  test('rejects duplicate email regardless of casing', async ({ client }) => {
    const { user: admin } = await createActorWithPermissions(['users.create'])

    const first = await client.post('/api/v1/users').loginAs(admin).json({
      name: 'Primero',
      email: 'duplicado@example.com',
      password: 'Password1',
      isActive: true,
    })
    first.assertCreated()

    const duplicate = await client.post('/api/v1/users').loginAs(admin).json({
      name: 'Segundo',
      email: 'DUPLICADO@example.com',
      password: 'Password1',
      isActive: true,
    })

    duplicate.assertConflict()
  })

  test('applies global Spanish VineJS validation messages to other modules', async ({
    assert,
    client,
  }) => {
    const { user: manager } = await createActorWithPermissions(['equipment.create'])

    const response = await client.post('/api/v1/equipment').loginAs(manager).json({
      internalCode: 'A',
      serial: 'SER-1234',
      type: 'Laptop',
    })

    response.assertStatus(422)
    const body = response.body() as unknown as {
      errors: Array<{ field: string; message: string }>
    }

    assert.isArray(body.errors)
    assert.equal(body.errors[0]?.field, 'internalCode')
    assert.include(body.errors[0]?.message, 'código interno')
  })
})
