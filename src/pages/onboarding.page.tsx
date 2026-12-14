import { useOnboardingStore } from "@/stores/onboarding.store";
import HeroBg from "../assets/hero.jpg";
import { useNavigate } from "react-router";
import {
    Stepper,
    StepperContent,
    StepperIndicator,
    StepperItem,
    StepperNav,
    StepperPanel,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
} from "@/components/reui/stepper";
import { Check, CheckIcon, CirclePile, Goal, HandCoins, LoaderCircleIcon, ReceiptText, ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Onboarding() {
    const navigate = useNavigate();
    const { steps, currentStep, nextStep, prevStep, goToStep } =
        useOnboardingStore();
    const isLast = currentStep === steps.length;

    const handleNext = () => {
        if (isLast) {
            navigate("/dashboard");
        } else {
            nextStep();
        }
    };

    return (
        <div className="relative flex flex-col h-full grow items-center justify-between overflow-hidden">
            {/* Background */}
            <div className="absolute inset-0 z-0">
                <img
                    src={HeroBg}
                    alt="UMKM Background"
                    className="w-full h-full object-cover blur-sm scale-110"
                />
                <div className="absolute inset-0 bg-linear-to-b from-slate-50/80 via-white/70 to-blue-50/80 backdrop-blur-sm" />
            </div>

            {/* Konten */}
            <div className="relative z-10 flex flex-col items-center w-full max-w-sm mx-auto px-6 pt-12 pb-6 flex-1">
                <Stepper
                    value={currentStep}
                    onValueChange={goToStep}
                    indicators={{
                        completed: <CheckIcon className="size-3.5" />,
                        loading: <LoaderCircleIcon className="size-3.5 animate-spin" />,
                    }}
                    className="w-full max-w-xl space-y-8"
                >
                    <StepperNav className="gap-3 *:flex-1 *:items-start">
                        {steps.map((step, index) => {
                            const stepNum = index + 1;
                            return (
                                <StepperItem
                                    key={step.id}
                                    step={stepNum}
                                    className="relative flex-1 items-start"
                                >
                                    <StepperTrigger
                                        className="flex grow flex-col items-start justify-center gap-2.5"
                                        asChild
                                    >
                                        <StepperIndicator className="data-[state=inactive]:border-border data-[state=inactive]:text-muted-foreground data-[state=completed]:bg-emerald-500 size-10 border-2 data-[state=completed]:text-white data-[state=inactive]:bg-transparent">
                                            {currentStep > stepNum ? (
                                                <Check className="size-4" />
                                            ) : step.id === "add_product" ? (
                                                <ScanBarcode className="size-4" />
                                            ) : step.id === "add_materials" ? (
                                                <CirclePile className="size-4" />
                                            ) : step.id === "add_recipes" ? (
                                                <ReceiptText className="size-4" />
                                            ) : step.id === "add_additional_costs" ? (
                                                <HandCoins className="size-4" />
                                            ) : step.id === "finish" ? (
                                                <Goal className="size-4" />
                                            ) : null}
                                        </StepperIndicator>
                                        <div className="flex flex-col items-start gap-1">
                                            <StepperTitle className="text-nowrap group-data-[state=inactive]/step:text-muted-foreground text-start text-sm font-semibold">
                                                {step.title}
                                            </StepperTitle>
                                            <div>
                                                <Badge className="hidden group-data-[state=active]/step:inline-flex bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                    In Progress
                                                </Badge>
                                                <Badge className="hidden group-data-[state=completed]/step:inline-flex bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300">
                                                    Completed
                                                </Badge>
                                                <Badge
                                                    variant="secondary"
                                                    className="text-muted-foreground hidden group-data-[state=inactive]/step:inline-flex"
                                                >
                                                    Pending
                                                </Badge>
                                            </div>
                                        </div>
                                    </StepperTrigger>
                                    {index < steps.length - 1 && (
                                        <StepperSeparator className="group-data-[state=completed]/step:bg-success bg-red-400 absolute inset-x-0 inset-s-10 top-4 m-0 group-data-[orientation=horizontal]/stepper-nav:w-[calc(100%-2rem)] group-data-[orientation=horizontal]/stepper-nav:flex-none" />
                                    )}
                                </StepperItem>
                            );
                        })}
                    </StepperNav>

                    <StepperPanel className="text-sm">
                        {steps.map((step, index) => (
                            <StepperContent
                                key={step.id}
                                value={index + 1}
                                className="flex items-center justify-center py-8"
                            >
                                <div className="flex flex-col items-center gap-4 text-center">
                                    <Badge className="text-xs font-semibold tracking-widest uppercase">
                                        Langkah {index + 1} dari {steps.length}
                                    </Badge>
                                    <h3 className="text-xl font-bold text-slate-800">
                                        {step.title}
                                    </h3>
                                </div>
                            </StepperContent>
                        ))}
                    </StepperPanel>

                    <div className="flex items-center justify-between gap-2.5">
                        <Button
                            variant="outline"
                            onClick={prevStep}
                            disabled={currentStep === 1}
                        >
                            Kembali
                        </Button>
                        <Button variant="outline" onClick={handleNext}>
                            {isLast ? "✨ Selesai" : "Lanjut"}
                        </Button>
                    </div>
                </Stepper>
            </div>
        </div>
    );
}