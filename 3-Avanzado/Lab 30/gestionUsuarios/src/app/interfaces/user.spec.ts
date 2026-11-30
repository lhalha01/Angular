import {
  DatosContacto,
  DatosLaborales,
  Entidad,
  InformacionPersonal,
  Ubicacion,
  UserFormData,
  UserInterface,
} from './user';

/**
 * Las interfaces no existen en tiempo de ejecución: esta spec comprueba la composición
 * (herencia múltiple con `extends`) en compilación, y los valores en ejecución.
 */
describe('interfaces de usuario', () => {
  const usuario: UserInterface = {
    id: 1,
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    phone: '600 000 000',
    website: 'ada.dev',
    city: 'Londres',
    company: 'Analytical Engines',
    avatar: 'https://example.com/a.png',
    createdAt: new Date(2020, 0, 1),
    isLocal: false,
  };

  it('UserInterface se puede usar como cada una de las interfaces atómicas que extiende', () => {
    const entidad: Entidad = usuario;
    const personal: InformacionPersonal = usuario;
    const contacto: DatosContacto = usuario;
    const ubicacion: Ubicacion = usuario;
    const laborales: DatosLaborales = usuario;
    const formulario: UserFormData = usuario;

    expect(entidad.id).toBe(1);
    expect(personal.firstName).toBe('Ada');
    expect(contacto.email).toBe('ada@example.com');
    expect(ubicacion.city).toBe('Londres');
    expect(laborales.company).toBe('Analytical Engines');
    expect(formulario.lastName).toBe('Lovelace');
  });

  it('UserFormData no exige los campos propios de UserInterface (id, avatar, fechas...)', () => {
    const formulario: UserFormData = {
      firstName: 'Grace',
      lastName: 'Hopper',
      email: 'grace@example.com',
      phone: '',
      website: '',
      city: 'Nueva York',
      company: 'Navy',
    };

    expect(Object.keys(formulario).sort()).toEqual([
      'city',
      'company',
      'email',
      'firstName',
      'lastName',
      'phone',
      'website',
    ]);
  });
});
