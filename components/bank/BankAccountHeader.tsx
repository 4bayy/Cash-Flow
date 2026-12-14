"use client"

import Link from "next/link";
import {
    Wallet,
    Landmark,
    TrendingUp,
    Plus,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@mui/material";
import Modal from "../common/Modal";
import AddBankAccountForm from "./AddBankAccountForm";


export default function BankAccountHeader() {

    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleAddAccount = (data: {
        bankName: string;
        accountName: string;
        accountNumber: string;
        balance: string;
    }) => {
        console.log("New Account:", data);

        // Later: Call your API here

        setIsModalOpen(false);
    };



    return (
        <>
            {/* Page Header */}
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
                        Bank Accounts
                    </h1>

                    <p className="mt-1 text-xs text-[#777777]">
                        Manage your connected bank accounts and track your finances in one place.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        href="/bank-accounts/manage"
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#DCDCDC] px-3 text-xs font-medium text-[#222222] transition-colors hover:bg-[#F7F7F7]"
                    >
                        Manage Accounts
                    </Link>

                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#111111] px-3 text-xs font-medium text-white transition-colors hover:bg-[#333333]"
                    >
                        <Plus size={14} />
                        Add Bank Account
                    </button>
                </div>
            </div>
           {/*  Reuable Modal Component */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Add Bank Account"
                description="Add your bank account details to track your balance."
            >
                <AddBankAccountForm
                    onClose={() => setIsModalOpen(false)}
                    onSubmit={handleAddAccount}
                />
            </Modal>
        </>
    )
}
