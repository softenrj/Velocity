// Copyright (c) 2026 Raj
// See LICENSE for details.

import Main from "./components/main";

import React from 'react'

function index({ children }: { children: React.ReactNode }) {
    return (
        <Main>{children}</Main>
    )
}

export default index