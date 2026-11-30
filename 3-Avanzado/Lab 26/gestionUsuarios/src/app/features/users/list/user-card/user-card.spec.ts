import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserInterface } from '../../../../interfaces/user';
import { UserCard } from './user-card';

const user = (id: number): UserInterface => ({
  id,
  firstName: 'Ana',
  lastName: 'García López',
  email: `ana${id}@example.com`,
  phone: '',
  website: '',
  city: 'Madrid',
  company: '',
  avatar: 'https://ui-avatars.com/api/?name=Ana',
  createdAt: new Date(Date.UTC(2024, 0, 1 + id)),
  isLocal: false,
});

describe('UserCard', () => {
  let fixture: ComponentFixture<UserCard>;

  const el = () => fixture.nativeElement as HTMLElement;
  const render = (u: UserInterface) => {
    fixture = TestBed.createComponent(UserCard);
    fixture.componentRef.setInput('user', u);
    fixture.detectChanges();
  };

  beforeEach(() => TestBed.configureTestingModule({ imports: [UserCard] }));

  it('muestra el usuario recibido: nombre, email, id, ciudad en mayúsculas y fecha de alta', () => {
    render(user(4));
    const text = el().textContent ?? '';
    expect(text).toContain('Sr. García López, Ana');
    expect(text).toContain('ana4@example.com');
    expect(text).toContain('ID 4');
    expect(text).toContain('MADRID');
    expect(text).toContain('Alta 05/01/2024');
  });

  it('el avatar usa la imagen del usuario y un texto alternativo con su nombre', () => {
    render(user(1));
    const img = el().querySelector('img') as HTMLImageElement;
    expect(img.src).toContain('ui-avatars.com');
    expect(img.alt).toBe('Avatar de Ana García López');
  });

  it('resalta la tarjeta solo si el id es par', () => {
    render(user(2));
    expect((el().querySelector('.user-row') as HTMLElement).style.backgroundColor).not.toBe('');

    render(user(3));
    expect((el().querySelector('.user-row') as HTMLElement).style.backgroundColor).toBe('');
  });

  it('"Detalle" emite viewDetails con el id', () => {
    render(user(7));
    const emitted: number[] = [];
    fixture.componentInstance.viewDetails.subscribe((id) => emitted.push(id));
    (el().querySelector('.btn-outline') as HTMLButtonElement).click();
    expect(emitted).toEqual([7]);
  });

  it('"Eliminar" emite remove con el usuario completo', () => {
    const u = user(5);
    render(u);
    const emitted: UserInterface[] = [];
    fixture.componentInstance.remove.subscribe((x) => emitted.push(x));
    (el().querySelector('.btn-danger') as HTMLButtonElement).click();
    expect(emitted).toEqual([u]);
  });

  it('los botones no emiten el evento contrario', () => {
    render(user(5));
    const viewDetails = jasmine.createSpy('viewDetails');
    const remove = jasmine.createSpy('remove');
    fixture.componentInstance.viewDetails.subscribe(viewDetails);
    fixture.componentInstance.remove.subscribe(remove);

    (el().querySelector('.btn-danger') as HTMLButtonElement).click();
    expect(viewDetails).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('se actualiza cuando el padre cambia el usuario', () => {
    render(user(1));
    fixture.componentRef.setInput('user', user(9));
    fixture.detectChanges();
    expect(el().textContent).toContain('ID 9');
    expect(el().textContent).not.toContain('ID 1 ');
  });
});
