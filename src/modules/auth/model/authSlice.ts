import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { sessionHint } from '@/shared/lib/sessionHint';
import { tokenStorage } from '@/shared/lib/tokenStorage';

import { getHomePath } from '../lib/area';

import type { AuthState, User } from './auth.types';

/* Solo estado de sesion. Las llamadas al backend viven en api/authApi.ts, que
   es el unico camino de datos de auth; antes habia thunks aqui que duplicaban
   esos mismos endpoints con rutas ya desactualizadas. */

/* La cookie que le dice al servidor a donde va cada quien (ver
   shared/lib/sessionHint) se escribe en los mismos tres momentos en que cambia
   la sesion, para que nunca diga otra cosa que localStorage. */
const recordarPortada = (user: User | null, isAuthenticated: boolean) => {
  if (isAuthenticated) sessionHint.save(getHomePath(user));
  else sessionHint.clear();
};

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  hydrated: false,
  loggingOut: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Restaura la sesion persistida al montar la app en el cliente. */
    hydrate: (state) => {
      state.user = tokenStorage.getUser<User>();
      state.isAuthenticated = tokenStorage.isAuthenticated();
      state.hydrated = true;
      recordarPortada(state.user, state.isAuthenticated);
    },
    /** La establece el login tras persistir los tokens. */
    setCredentials: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.hydrated = true;
      recordarPortada(action.payload, true);
    },
    /* Al cambiar la contrasena provisional: se suelta el bloqueo sin pedir
       otra vez el perfil, y se guarda para que no vuelva al recargar. */
    passwordChanged: (state) => {
      if (!state.user?.mustChangePassword) return;
      state.user.mustChangePassword = false;
      tokenStorage.saveUser({ ...state.user });
    },
    logout: (state) => {
      tokenStorage.clear();
      sessionHint.clear();
      state.user = null;
      state.isAuthenticated = false;
    },
    /* El velo de cerrar sesion. Va en el estado y no dentro del componente que
       tiene el boton porque ese componente desaparece al cerrar —la cabecera
       del area, el panel del proveedor— y se llevaria el velo con el. */
    logoutStarted: (state) => {
      state.loggingOut = true;
    },
    logoutFinished: (state) => {
      state.loggingOut = false;
    },
  },
});

export const {
  hydrate,
  setCredentials,
  passwordChanged,
  logout,
  logoutStarted,
  logoutFinished,
} = authSlice.actions;
export default authSlice.reducer;
