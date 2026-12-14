/* API publica del feature. Nada fuera de features/auth debe importar rutas
   internas (../model, ../api, ../ui): solo lo que se exporta aqui. */

export { AuthInitializer } from './ui/AuthInitializer';
export { PendingApprovalNotice } from './ui/PendingApprovalNotice';
export { AreaGuard } from './ui/AreaGuard';
export { default as LoginModal } from './ui/LoginModal';
export { SessionOverlay } from './ui/SessionOverlay';
export { default as RegisterSection } from './ui/RegisterSection';
export { default as RegisterModal } from './ui/RegisterModal';
export { default as ForgotPasswordSection } from './ui/ForgotPasswordSection';
export { default as ForgotPasswordModal } from './ui/ForgotPasswordModal';
export { ResetPasswordScreen } from './ui/ResetPasswordScreen';
export { VerifyEmailScreen } from './ui/VerifyEmailScreen';
export { SecurityScreen } from './ui/SecurityScreen';
export { MyProfileScreen } from './ui/MyProfileScreen';

export { useAuth } from './hooks/useAuth';
export { getAccountLabel, getRoleLabel } from './lib/roleLabel';

export { useGetProfileQuery } from './api/authApi';
export { default as authReducer } from './model/authSlice';

export type { OrganizationType, Role, RoleName, User } from './model/auth.types';

export { getUserArea, belongsToArea, getHomePath, getAccountPath } from './lib/area';
export type { Area } from './lib/area';
