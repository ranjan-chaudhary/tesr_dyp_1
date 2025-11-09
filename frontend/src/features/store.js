import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice.js';
import socketMiddleware from '../middleware/socketMiddleware.js';

export const store = configureStore({
  reducer: { auth: authReducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(socketMiddleware),
});

export default store;
