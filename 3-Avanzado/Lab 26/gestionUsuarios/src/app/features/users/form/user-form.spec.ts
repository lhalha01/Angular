import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ApiUser, UserFormData } from '../../../interfaces/user';
import { UserForm } from './user-form';

const API = 'https://jsonplaceholder.typicode.com/users';

const apiUsers: ApiUser[] = [
  { id: 1, name: 'Ana Pérez', email: 'ana@example.com' },
  { id: 2, name: 'Luis Gómez', email: 'luis@example.com' },
];

describe('UserForm (formularios reactivos)', () => {
  let fixture: ComponentFixture<UserForm>;
  let http: HttpTestingController;
  let submitted: UserFormData[];

  const el = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  const type = (id: string, value: string) => {
    el(id).value = value;
    el(id).dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const blur = (id: string) => {
    el(id).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };
  const submitForm = () => {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const text = () => fixture.nativeElement.textContent as string;
  const button = () => fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;
  /** Deja pasar la espera del validador asíncrono y atiende la petición de usuarios si hace falta. */
  const settle = () => {
    tick(500);
    const pending = http.match(API);
    pending.forEach((r) => r.flush(apiUsers));
    fixture.detectChanges();
  };

  function create(initial?: UserFormData) {
    TestBed.configureTestingModule({
      imports: [UserForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UserForm);
    if (initial) {
      fixture.componentRef.setInput('initial', initial);
    }
    submitted = [];
    fixture.componentInstance.submitted.subscribe((v) => submitted.push(v));
    fixture.detectChanges();
  }

  const fillValid = () => {
    type('firstName', ' Marta ');
    type('lastName', 'Ruiz');
    type('email', 'marta@example.com');
  };

  describe('alta', () => {
    beforeEach(() => create());

    it('empieza vacío y sin errores visibles', () => {
      expect(el('firstName').value).toBe('');
      expect(fixture.nativeElement.querySelector('.error')).toBeNull();
    });

    it('el error de un campo aparece al tocarlo, no antes', () => {
      type('firstName', '');
      expect(fixture.nativeElement.querySelector('.error')).toBeNull();
      blur('firstName');
      expect(text()).toContain('El nombre es obligatorio.');
    });

    it('al enviar vacío marca todos los campos y no emite', () => {
      submitForm();
      expect(submitted).toEqual([]);
      expect(text()).toContain('El nombre es obligatorio.');
      expect(text()).toContain('Los apellidos son obligatorios.');
      expect(text()).toContain('El email es obligatorio.');
    });

    it('valida mínimo de 2 caracteres, teléfono y web con los validadores propios', () => {
      type('firstName', 'A');
      type('phone', 'abc');
      type('website', 'sin espacios.com');
      submitForm();
      expect(text()).toContain('Mínimo 2 caracteres.');
      expect(text()).toContain('Formato no válido');
      expect(text()).toContain('Introduce una dirección web válida.');
    });

    it('rechaza un email con formato incorrecto', () => {
      type('email', 'no-es-un-email');
      blur('email');
      expect(text()).toContain('Introduce un email válido.');
    });

    it('emite los datos recortados cuando todo es válido', fakeAsync(() => {
      fillValid();
      settle();
      submitForm();
      expect(submitted).toEqual([
        {
          firstName: 'Marta',
          lastName: 'Ruiz',
          email: 'marta@example.com',
          phone: '',
          city: '',
          company: '',
          website: '',
        },
      ]);
    }));

    it('mientras comprueba el email muestra el aviso y desactiva el botón', fakeAsync(() => {
      fillValid();
      expect(text()).toContain('Comprobando disponibilidad');
      expect(button().disabled).toBeTrue();
      submitForm();
      expect(submitted).toEqual([]); // no se envía con la comprobación pendiente
      settle();
      expect(text()).not.toContain('Comprobando disponibilidad');
      expect(button().disabled).toBeFalse();
    }));

    it('rechaza un email que ya usa otro usuario', fakeAsync(() => {
      type('firstName', 'Marta');
      type('lastName', 'Ruiz');
      type('email', 'ANA@example.com');
      settle();
      blur('email');
      expect(text()).toContain('Ya existe un usuario con ese email.');
      submitForm();
      expect(submitted).toEqual([]);
    }));
  });

  describe('edición', () => {
    const initial: UserFormData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      phone: '600 123 456',
      city: 'Madrid',
      company: 'ACME',
      website: 'ana.dev',
    };

    // Cada test crea el formulario dentro de fakeAsync: al cargar los valores iniciales se lanza
    // la validación asíncrona del email, que usa un temporizador.
    it('rellena el formulario con los valores iniciales (patchValue/reset)', fakeAsync(() => {
      create(initial);
      settle();
      expect(el('firstName').value).toBe('Ana');
      expect(el('email').value).toBe('ana@example.com');
      expect(el('website').value).toBe('ana.dev');
    }));

    it('su propio email no cuenta como repetido', fakeAsync(() => {
      create(initial);
      settle();
      submitForm();
      expect(submitted).toEqual([initial]);
    }));

    it('no permite quedarse con el email de otro usuario', fakeAsync(() => {
      create(initial);
      settle();
      type('email', 'luis@example.com');
      settle();
      blur('email');
      expect(text()).toContain('Ya existe un usuario con ese email.');
    }));
  });
});
