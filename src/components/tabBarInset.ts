// How much of the bottom of the screen the floating tab bar covers. Tab screens
// read this to pad their content; screens outside the tabs get 0.
import { createContext, useContext } from 'react';

export const TabBarInset = createContext(0);
export const useTabBarInset = () => useContext(TabBarInset);
