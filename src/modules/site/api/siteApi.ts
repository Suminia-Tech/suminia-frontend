import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse } from '@/shared/api/types';

import type { EcosystemInterestRequest } from '../model/site.types';

export const siteApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    registerEcosystemInterest: builder.mutation<ApiResponse<null>, EcosystemInterestRequest>({
      query: (body) => ({ url: '/public/ecosystem-interest', method: 'POST', body }),
    }),
  }),
});

export const { useRegisterEcosystemInterestMutation } = siteApi;
