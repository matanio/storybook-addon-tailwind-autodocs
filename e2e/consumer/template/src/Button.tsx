import React from 'react';

type ButtonProps = {
    label: string;
};

export const Button = ({ label }: ButtonProps) => (
    <button
        type="button"
        className="rounded bg-lagoon px-4 py-2 font-display text-white"
    >
        {label}
    </button>
);
