import React from 'react';

type ButtonProps = {
    label: string;
};

export const Button = ({ label }: ButtonProps) => (
    <button type="button">{label}</button>
);
