import React from 'react';
import { Routes, Route} from "react-router-dom";
import BorrowerDashboard from "@/features/borrower/pages/Dashboard"
import ExploreItemsPage from "@/features/borrower/pages/ExploreItemsPage"
import ItemDetailPage from '@/features/borrower/pages/ItemDetailPage';
import BorrowerProfilePage from "@/features/borrower/pages/BorrowerProfilePage";


export default function BorrowerDashboardRoutes(){
    return(
        <Routes>
            <Route path='/' element={<ExploreItemsPage/>} />
            <Route path='/dashboard' element={<BorrowerDashboard/>} />
            <Route path='/profile' element={<BorrowerProfilePage/>} />
            
            <Route path="/items/:id" element={<ItemDetailPage />} />
        </Routes>
    );
}