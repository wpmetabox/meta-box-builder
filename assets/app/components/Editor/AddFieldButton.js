import { Button, Modal } from "@wordpress/components";
import { useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import useClipboard from "../../hooks/useClipboard";
import AddFieldContent from "../AddFieldContent";

const AddFieldButton = ( { addField, pasteField, variant = 'primary', text = __( '+ Add Field', 'meta-box-builder' ) } ) => {
	const [ isOpen, setOpen ] = useState( false );
	const canPaste = useClipboard( state => !!state.field );
	const openModal = () => setOpen( true );
	const closeModal = () => setOpen( false );

	return (
		<div className="mb-editor__add-field-button">
			<Button variant={ variant } onClick={ openModal } title={ __( 'Add a new field', 'meta-box-builder' ) }>
				{ text }
			</Button>
			{
				canPaste &&
				<Button variant="secondary" onClick={ pasteField } title={ __( 'Paste the copied field', 'meta-box-builder' ) }>
					{ __( 'Paste', 'meta-box-builder' ) }
				</Button>
			}
			{
				isOpen && (
					<Modal focusOnMount="firstContentElement" title={ __( 'Add a new field', 'meta-box-builder' ) } size="large" onRequestClose={ closeModal }>
						<AddFieldContent addField={ addField } onSelect={ closeModal } />
					</Modal>
				)
			}
		</div>
	);
};

export default AddFieldButton;
