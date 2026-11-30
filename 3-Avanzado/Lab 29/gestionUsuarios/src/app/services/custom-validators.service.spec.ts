import { FormControl } from '@angular/forms';
import { fakeAsync, tick } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { CustomValidators } from './custom-validators.service';

describe('CustomValidators', () => {
  const validators = new CustomValidators();
  const control = (value: unknown) => new FormControl(value);

  describe('telefonoValido', () => {
    const validate = (value: unknown) => validators.telefonoValido()(control(value));

    it('acepta los formatos de la API y los habituales', () => {
      for (const phone of ['1-770-736-8031 x56442', '210.067.6132', '+34 600 123 456', '(91) 123-4567']) {
        expect(validate(phone)).withContext(phone).toBeNull();
      }
    });

    it('un campo vacío es válido (es opcional)', () => {
      expect(validate('')).toBeNull();
      expect(validate(null)).toBeNull();
      expect(validate('   ')).toBeNull();
    });

    it('rechaza letras, símbolos y longitudes fuera de rango', () => {
      for (const phone of ['abc123456', '12345', 'tel: 600123456', '1'.repeat(26)]) {
        expect(validate(phone)).withContext(phone).toEqual({ telefonoInvalido: true });
      }
    });
  });

  describe('urlValida', () => {
    const validate = (value: unknown) => validators.urlValida()(control(value));

    it('acepta direcciones con o sin protocolo', () => {
      for (const url of ['ejemplo.com', 'https://ejemplo.com', 'http://sub.ejemplo.org/ruta?x=1', 'hildegard.org']) {
        expect(validate(url)).withContext(url).toBeNull();
      }
    });

    it('un campo vacío es válido (es opcional)', () => {
      expect(validate('')).toBeNull();
      expect(validate(undefined)).toBeNull();
    });

    it('rechaza lo que no parece una dirección web', () => {
      for (const url of ['ejemplo', 'ht tp://x.com', 'sin espacios.com', 'http://']) {
        expect(validate(url)).withContext(url).toEqual({ urlInvalida: true });
      }
    });
  });

  describe('emailUnico (asíncrono)', () => {
    const run = (value: unknown, isTaken: (e: string) => Observable<boolean>, delay?: number) => {
      let result: unknown = 'pendiente';
      (validators.emailUnico(isTaken, delay)(control(value)) as Observable<unknown>).subscribe((r) => (result = r));
      return () => result;
    };

    it('espera el retardo antes de consultar (hace de debounce)', fakeAsync(() => {
      const isTaken = jasmine.createSpy('isTaken').and.returnValue(of(false));
      const result = run('a@b.com', isTaken, 500);
      tick(499);
      expect(isTaken).not.toHaveBeenCalled();
      tick(1);
      expect(isTaken).toHaveBeenCalledOnceWith('a@b.com');
      expect(result()).toBeNull();
    }));

    it('devuelve el error cuando el email ya está en uso (normalizado a minúsculas)', fakeAsync(() => {
      const isTaken = jasmine.createSpy('isTaken').and.returnValue(of(true));
      const result = run('  Ana@Example.COM ', isTaken);
      tick(500);
      expect(isTaken).toHaveBeenCalledOnceWith('ana@example.com');
      expect(result()).toEqual({ emailUnico: true });
    }));

    it('un valor vacío es válido y no consulta nada', () => {
      const isTaken = jasmine.createSpy('isTaken');
      const result = run('', isTaken);
      expect(result()).toBeNull();
      expect(isTaken).not.toHaveBeenCalled();
    });

    it('si la consulta falla se da por válido', fakeAsync(() => {
      const result = run('a@b.com', () => throwError(() => new Error('sin red')));
      tick(500);
      expect(result()).toBeNull();
    }));
  });
});
