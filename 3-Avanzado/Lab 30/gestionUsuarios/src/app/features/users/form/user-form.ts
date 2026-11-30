import { Component, OnInit, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import { UserFormData } from '../../../interfaces/user';
import { CustomValidators } from '../../../services/custom-validators.service';
import { User } from '../../../services/user';

/**
 * Formulario reutilizable (alta y edición) basado en formularios reactivos: el modelo
 * (`FormGroup`) vive en la clase, con sus validadores síncronos (required, email, minLength y los
 * de `CustomValidators`) y uno asíncrono (email no repetido).
 */
@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule],
  templateUrl: './user-form.html',
  styleUrl: './user-form.scss',
})
export class UserForm implements OnInit {
  /** Valores iniciales (vacíos para un alta, los del usuario para una edición). */
  readonly initial = input<UserFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
    company: '',
    website: '',
  });
  readonly submitLabel = input('Guardar');
  readonly submitted = output<UserFormData>();

  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly validators = inject(CustomValidators);
  private readonly userService = inject(User);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: [
      '',
      [Validators.required, Validators.email],
      [this.validators.emailUnico((email) => this.isEmailTaken(email))],
    ],
    phone: ['', this.validators.telefonoValido()],
    city: [''],
    company: [''],
    website: ['', this.validators.urlValida()],
  });

  ngOnInit(): void {
    // El formulario trabaja sobre su propia copia: el usuario original no cambia hasta enviar.
    this.form.reset(this.initial());
  }

  /** ¿Hay que enseñar el error de este campo? Una vez tocado (o al intentar enviar). */
  protected showErrors(name: keyof UserFormData): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected onSubmit(): void {
    if (this.form.pending) {
      return; // el email aún se está comprobando; el botón también está desactivado
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // así aparecen los errores de todos los campos a la vez
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      ...value,
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      email: value.email.trim(),
    });
  }

  /** En una edición, el email del propio usuario no cuenta como repetido. */
  private isEmailTaken(email: string) {
    const own = this.initial().email.trim().toLowerCase();
    return this.userService
      .getUsers()
      .pipe(map((users) => email !== own && users.some((u) => u.email.toLowerCase() === email)));
  }
}
