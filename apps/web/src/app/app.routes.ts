import { Routes } from '@angular/router';
import { Home, Login } from './app';
export const routes: Routes = [{path:'acceso',component:Login},{path:'',component:Home,pathMatch:'full'},{path:'administracion/:section',component:Home},{path:'infraestructura/:section',component:Home},{path:'**',redirectTo:''}];
