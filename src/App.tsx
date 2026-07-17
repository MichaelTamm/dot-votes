import React from 'react';
import { Admin, Resource, CustomRoutes } from 'react-admin';
import { BrowserRouter, Route } from 'react-router-dom';
import { authProvider, dataProvider } from './providers';
import { appTheme } from './theme';
import Home from './components/Home';
import PollList from './components/Dashboard';
import { PollCreate, PollEdit } from './components/PollCreateEdit';
import VoteView from './components/VoteView';
import ShowView from './components/ShowView';
import LoginPage from './components/LoginPage';

export default function App() {
  return (
    <BrowserRouter>
      <Admin 
        theme={appTheme} 
        dataProvider={dataProvider} 
        authProvider={authProvider}
        loginPage={LoginPage}
        disableTelemetry
      >
        <CustomRoutes noLayout>
          {/* Public Landings, Voting views and Presenter screens */}
          <Route path="/" element={<Home />} />
          <Route path="/abstimmung/:code" element={<VoteView />} />
          <Route path="/present/:code" element={<ShowView />} />
        </CustomRoutes>
        
        {/* Admin Dashboard Resource for Creators */}
        <Resource 
          name="dot-votes" 
          list={PollList} 
          create={PollCreate} 
          edit={PollEdit} 
        />
      </Admin>
    </BrowserRouter>
  );
}
