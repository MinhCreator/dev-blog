"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type FormProps = React.FormHTMLAttributes<HTMLFormElement>;

const Form = React.forwardRef<HTMLFormElement, FormProps>(({ className, ...props }, ref) => (
  <form
    ref={ref}
    className={cn(className)}
    {...props}
  />
));
Form.displayName = "Form";

export { Form };
